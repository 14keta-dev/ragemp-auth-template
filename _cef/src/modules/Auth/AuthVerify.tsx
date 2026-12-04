import { useEffect, useState, type FC } from "react";
import { useLocation, useNavigate } from "react-router";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import rpc from "rage-rpc";
import { AuthApiEventNames, AuthRules, type AuthVerifyRouteState } from "@shared";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw } from "lucide-react";

type Props = {
    email?: string;
};

const DEFAULT_COOLDOWN_SECONDS = 60;

const verifySchema = z.object({
    code: z.string().regex(AuthRules.verifyCode.pattern, "Enter the 6-digit code"),
});

type VerifyValues = z.infer<typeof verifySchema>;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const wrapperClass =
    "relative transition-transform focus-within:-translate-x-0.5 focus-within:-translate-y-0.5 " +
    "focus-within:shadow-[4px_4px_0_0_var(--color-primary)] motion-reduce:transition-none";
const codeInputClass =
    "h-16 rounded-none border-2 border-primary bg-background pl-[0.5em] text-center font-mono text-3xl font-bold " +
    "tracking-[0.5em] text-foreground shadow-none dark:bg-background " +
    "placeholder:font-normal placeholder:text-muted-foreground/40 focus-visible:ring-0 focus-visible:border-primary";
const labelClass = "font-mono text-[13px] font-bold";

export const AuthVerify: FC<Props> = ({ email: emailProp }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const routeState = location.state as Partial<AuthVerifyRouteState> | null;
    const email = emailProp ?? routeState?.email;
    const cooldown = routeState?.cooldown ?? DEFAULT_COOLDOWN_SECONDS;

    const [secondsLeft, setSecondsLeft] = useState(cooldown);
    const [resending, setResending] = useState(false);

    const form = useForm<VerifyValues>({
        resolver: zodResolver(verifySchema),
        defaultValues: { code: "" },
    });

    useEffect(() => {
        form.reset({ code: "" });

        const endsAt = Date.now() + cooldown * 1000;
        const tick = () => setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));

        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.key, cooldown]);

    async function onSubmit(values: VerifyValues) {
        try {
            await rpc.callClient(AuthApiEventNames.VerifyEmail, values.code);
        } catch (e) {
            console.error("Verify request failed", e);
        }

        await sleep(1000);
    }

    async function onResend() {
        if (resending || secondsLeft > 0) return;
        setResending(true);

        try {
            await rpc.callClient(AuthApiEventNames.ResendCode);
        } catch (e) {
            console.error("Resend request failed", e);
        }

        await sleep(1000);
        setResending(false);
    }

    function onBack() {
        navigate("/auth", { state: { screen: "signUp" }, replace: true });
    }

    const isSubmitting = form.formState.isSubmitting;

    return (
        <div className="flex h-screen items-center justify-center p-4">
            <Card className="w-full max-w-md gap-0 rounded-none border-2 border-primary bg-card py-0 shadow-[10px_10px_0_0_var(--color-primary)]">
                {/* solid title bar: the card's one loud block */}
                <div className="border-b-2 border-primary bg-primary px-7 py-2.5 font-mono text-xs font-bold text-primary-foreground">
                    Email verification
                </div>

                <CardHeader className="gap-3 px-7 pb-0 pt-7">
                    <CardTitle className="text-[2.75rem] font-black uppercase leading-[0.92] tracking-tighter">
                        Verify your email
                    </CardTitle>
                    <CardDescription className="font-mono text-sm leading-relaxed text-foreground/70">
                        {email ? (
                            <>
                                We sent a 6-digit code to{" "}
                                <span className="break-all font-bold text-foreground">{email}</span>.
                            </>
                        ) : (
                            "We sent a 6-digit code to your email."
                        )}{" "}
                        It expires in 15 minutes. Check your spam folder if you don't see it.
                    </CardDescription>
                </CardHeader>

                <CardContent className="px-7 pb-8 pt-7">
                    <form id="verify-form" onSubmit={form.handleSubmit(onSubmit)}>
                        <FieldGroup className="gap-6">
                            <Controller
                                name="code"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid} className="gap-2">
                                        <FieldLabel htmlFor="verify-code" className={labelClass}>
                                            Verification code
                                        </FieldLabel>
                                        <div className={wrapperClass}>
                                            <Input
                                                {...field}
                                                id="verify-code"
                                                type="text"
                                                inputMode="numeric"
                                                autoComplete="one-time-code"
                                                autoFocus
                                                maxLength={6}
                                                placeholder="000000"
                                                aria-invalid={fieldState.invalid}
                                                className={codeInputClass}
                                                onChange={(e) =>
                                                    field.onChange(e.target.value.replace(/\D/g, "").slice(0, 6))
                                                }
                                            />
                                        </div>
                                        {fieldState.invalid && (
                                            <FieldError className="font-mono text-xs font-bold">
                                                {fieldState.error?.message}
                                            </FieldError>
                                        )}
                                    </Field>
                                )}
                            />

                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="h-14 w-full rounded-none border-2 border-primary bg-primary font-mono text-base font-black uppercase tracking-wide text-primary-foreground shadow-[6px_6px_0_0_var(--color-muted-foreground)] transition-[transform,box-shadow,background-color,color] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-background hover:text-primary hover:shadow-[8px_8px_0_0_var(--color-primary)] active:translate-x-1.5 active:translate-y-1.5 active:shadow-none disabled:opacity-60 motion-reduce:transition-none"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" strokeWidth={3} />
                                        Verifying…
                                    </>
                                ) : (
                                    "Verify"
                                )}
                            </Button>
                        </FieldGroup>
                    </form>

                    {/* secondary action: fills up during the cooldown, becomes a solid block when ready */}
                    <Button
                        type="button"
                        variant="outline"
                        disabled={resending || secondsLeft > 0}
                        onClick={onResend}
                        className={
                            "group relative mt-4 h-12 w-full overflow-hidden rounded-none border-2 border-primary bg-background " +
                            "font-mono text-sm font-bold uppercase tracking-wide text-primary tabular-nums " +
                            "transition-[transform,box-shadow,background-color,color] " +
                            "enabled:shadow-[4px_4px_0_0_var(--color-primary)] " +
                            "enabled:hover:-translate-x-0.5 enabled:hover:-translate-y-0.5 enabled:hover:bg-primary " +
                            "enabled:hover:text-primary-foreground enabled:hover:shadow-[6px_6px_0_0_var(--color-muted-foreground)] " +
                            "enabled:active:translate-x-1 enabled:active:translate-y-1 enabled:active:shadow-none " +
                            "disabled:border-dashed disabled:border-muted-foreground disabled:text-muted-foreground disabled:opacity-100 " +
                            "motion-reduce:transition-none"
                        }
                    >
                        {/* cooldown progress bar */}
                        {secondsLeft > 0 && (
                            <span
                                aria-hidden
                                className="absolute inset-y-0 left-0 bg-primary/10 transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
                                style={{ width: `${((cooldown - secondsLeft) / cooldown) * 100}%` }}
                            />
                        )}

                        <span className="relative flex items-center justify-center gap-2">
                            {resending ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" strokeWidth={3} />
                                    Sending…
                                </>
                            ) : secondsLeft > 0 ? (
                                `Resend code in ${secondsLeft}s`
                            ) : (
                                <>
                                    <RefreshCw className="size-4 transition-transform group-hover:rotate-180" strokeWidth={3} />
                                    Resend code
                                </>
                            )}
                        </span>
                    </Button>
                </CardContent>

                <CardFooter className="justify-between gap-3 border-t-2 border-primary px-7 py-4 font-mono text-sm">
                    <span>Wrong email?</span>
                    <button
                        type="button"
                        className="px-1 font-bold underline decoration-2 underline-offset-4 hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-none"
                        onClick={onBack}
                    >
                        Back to sign up
                    </button>
                </CardFooter>
            </Card>
        </div>
    );
};