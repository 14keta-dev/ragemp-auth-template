import { useState, type FC } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import rpc from "rage-rpc";
import { AuthApiEventNames, AuthRules, type AuthApiSignInData, type AuthScreen } from "@shared";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Info, Loader2, Lock, TriangleAlert, User } from "lucide-react";

type Props = {
    onChange: (screen: AuthScreen) => void;
    notice?: string;
};

const loginSchema = z.object({
    username: z
        .string()
        .min(1, "Enter your username")
        .max(AuthRules.username.max, `Username cannot exceed ${AuthRules.username.max} characters`),
    password: z
        .string()
        .min(1, "Enter your password")
        .max(AuthRules.password.max, `Password cannot exceed ${AuthRules.password.max} characters`),
    remember: z.boolean(),
});

type LoginValues = z.infer<typeof loginSchema>;


const inputClass =
    "h-12 rounded-none border-2 border-primary bg-background pl-11 font-mono text-[15px] text-foreground shadow-none dark:bg-background " +
    "placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:border-primary";

const wrapperClass =
    "relative transition-transform focus-within:-translate-x-0.5 focus-within:-translate-y-0.5 " +
    "focus-within:shadow-[4px_4px_0_0_var(--color-primary)] motion-reduce:transition-none";
const iconClass = "pointer-events-none absolute left-3.5 top-1/2 z-10 size-[18px] -translate-y-1/2 text-primary";
const labelClass = "font-mono text-[13px] font-bold";

export const LogInCard: FC<Props> = ({ onChange, notice }) => {
    const [showPassword, setShowPassword] = useState(false);
    const [capsLock, setCapsLock] = useState(false);

    const form = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { username: "", password: "", remember: false },
    });

    async function onSubmit(values: LoginValues) {
        const data: AuthApiSignInData = {
            username: values.username.trim(),
            password: values.password,
            remember: values.remember,
        };

        try {
            await rpc.callClient(AuthApiEventNames.SignIn, data);
        } catch (e) {
            console.error("Sign in request failed", e);
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    const isSubmitting = form.formState.isSubmitting;

    return (
        <Card className="w-full max-w-md gap-0 rounded-none border-2 border-primary bg-card py-0 shadow-[10px_10px_0_0_var(--color-primary)]">
            <div className="border-b-2 border-primary bg-primary px-7 py-2.5 font-mono text-xs font-bold text-primary-foreground">
                Account access
            </div>

            <CardHeader className="gap-3 px-7 pb-0 pt-7">
                <CardTitle className="text-[2.75rem] font-black uppercase leading-[0.92] tracking-tighter">
                    Welcome back
                </CardTitle>
                <CardDescription className="font-mono text-sm leading-relaxed text-foreground/70">
                    Enter your account details to continue.
                </CardDescription>
            </CardHeader>

            <CardContent className="px-7 pb-8 pt-7">
                {notice && (
                    <div
                        role="status"
                        className="mb-6 flex items-stretch border-2 border-primary font-mono text-sm leading-snug"
                    >
                        <div className="flex w-10 shrink-0 items-center justify-center bg-primary text-primary-foreground">
                            <Info className="size-4" strokeWidth={2.5} />
                        </div>
                        <span className="px-3 py-2.5">{notice}</span>
                    </div>
                )}

                <form id="login-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
                    <FieldGroup className="gap-6">
                        <Controller
                            name="username"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid} className="gap-2">
                                    <FieldLabel htmlFor="login-username" className={labelClass}>
                                        Username
                                    </FieldLabel>
                                    <div className={wrapperClass}>
                                        <User className={iconClass} strokeWidth={2.5} />
                                        <Input
                                            {...field}
                                            id="login-username"
                                            type="text"
                                            autoComplete="username"
                                            autoFocus
                                            aria-invalid={fieldState.invalid}
                                            className={inputClass}
                                        />
                                    </div>
                                    {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
                                </Field>
                            )}
                        />

                        <Controller
                            name="password"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid} className="gap-2">
                                    <FieldLabel htmlFor="login-password" className={labelClass}>
                                        Password
                                    </FieldLabel>
                                    <div className={wrapperClass}>
                                        <Lock className={iconClass} strokeWidth={2.5} />
                                        <Input
                                            {...field}
                                            id="login-password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="current-password"
                                            aria-invalid={fieldState.invalid}
                                            className={`${inputClass} pr-14`}
                                            onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                                            onBlur={() => {
                                                field.onBlur();
                                                setCapsLock(false);
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((v) => !v)}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            className="absolute inset-y-0 right-0 z-10 flex w-12 items-center justify-center border-l-2 border-primary text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-none"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="size-[18px]" strokeWidth={2.5} />
                                            ) : (
                                                <Eye className="size-[18px]" strokeWidth={2.5} />
                                            )}
                                        </button>
                                    </div>
                                    {capsLock && (
                                        <p className="flex w-fit items-center gap-1.5 bg-primary px-2 py-0.5 font-mono text-xs font-bold text-primary-foreground">
                                            <TriangleAlert className="size-3.5" strokeWidth={2.5} />
                                            Caps Lock is on
                                        </p>
                                    )}
                                    {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
                                </Field>
                            )}
                        />

                        <Controller
                            name="remember"
                            control={form.control}
                            render={({ field }) => (
                                <div className="flex items-center gap-3">
                                    <Checkbox
                                        id="login-remember"
                                        checked={field.value}
                                        onCheckedChange={(checked) => field.onChange(checked === true)}
                                        onBlur={field.onBlur}
                                        ref={field.ref}
                                        className="size-5 rounded-none border-2 border-primary bg-background shadow-none dark:bg-background data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary"
                                    />
                                    <label
                                        htmlFor="login-remember"
                                        className="cursor-pointer select-none font-mono text-sm"
                                    >
                                        Keep me logged in
                                    </label>
                                </div>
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
                                    Logging in…
                                </>
                            ) : (
                                "Log in"
                            )}
                        </Button>
                    </FieldGroup>
                </form>
            </CardContent>

            <CardFooter className="justify-between gap-3 border-t-2 border-primary px-7 py-4 font-mono text-sm">
                <span>New here?</span>
                <button
                    type="button"
                    className="px-1 font-bold underline decoration-2 underline-offset-4 hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-none"
                    onClick={() => onChange("signUp")}
                >
                    Create an account
                </button>
            </CardFooter>
        </Card>
    );
};