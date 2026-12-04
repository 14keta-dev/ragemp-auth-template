import { useState, type FC } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import rpc from "rage-rpc";
import { AuthApiEventNames, AuthRules, type AuthApiSignUpData, type AuthScreen } from "@shared";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Info, Loader2, Lock, Mail, User } from "lucide-react";

type Props = {
    onChange: (screen: AuthScreen) => void;
    notice?: string;
};

const signupSchema = z
    .object({
        username: z
            .string()
            .trim()
            .min(AuthRules.username.min, `Username must be at least ${AuthRules.username.min} characters long`)
            .max(AuthRules.username.max, `Username cannot exceed ${AuthRules.username.max} characters`)
            .regex(AuthRules.username.pattern, "Letters, numbers and underscores only"),
        email: z
            .string()
            .trim()
            .min(1, "Email is required")
            .max(AuthRules.email.max, `Email cannot exceed ${AuthRules.email.max} characters`)
            .regex(AuthRules.email.pattern, "Enter a valid email address"),
        password: z
            .string()
            .min(AuthRules.password.min, `Password must be at least ${AuthRules.password.min} characters long`)
            .max(AuthRules.password.max, `Password cannot exceed ${AuthRules.password.max} characters`),
        repass: z.string().min(1, "Please repeat your password"),
    })
    .refine((v) => v.password === v.repass, {
        path: ["repass"],
        message: "Passwords don't match",
    });

type SignUpValues = z.infer<typeof signupSchema>;

const inputClass =
    "h-12 rounded-none border-2 border-primary bg-background pl-11 font-mono text-[15px] text-foreground shadow-none dark:bg-background " +
    "placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:border-primary";
const wrapperClass =
    "relative transition-transform focus-within:-translate-x-0.5 focus-within:-translate-y-0.5 " +
    "focus-within:shadow-[4px_4px_0_0_var(--color-primary)] motion-reduce:transition-none";
const iconClass = "pointer-events-none absolute left-3.5 top-1/2 z-10 size-[18px] -translate-y-1/2 text-primary";
const labelClass = "font-mono text-[13px] font-bold";

export const SignUpCard: FC<Props> = ({ onChange, notice }) => {
    const [showPassword, setShowPassword] = useState(false);

    const form = useForm<SignUpValues>({
        resolver: zodResolver(signupSchema),
        defaultValues: { username: "", email: "", password: "", repass: "" },
    });

    async function onSubmit(values: SignUpValues) {
        const data: AuthApiSignUpData = {
            username: values.username.trim(),
            email: values.email.trim(),
            password: values.password,
            repass: values.repass,
        };

        try {
            await rpc.callClient(AuthApiEventNames.SignUp, data);
        } catch (e) {
            console.error("Sign up request failed", e);
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    const isSubmitting = form.formState.isSubmitting;

    const renderToggle = (visible: boolean, setVisible: (fn: (v: boolean) => boolean) => void, label: string) => (
        <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={`${visible ? "Hide" : "Show"} ${label}`}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 z-10 flex w-12 items-center justify-center border-l-2 border-primary text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-none"
        >
            {visible ? (
                <EyeOff className="size-[18px]" strokeWidth={2.5} />
            ) : (
                <Eye className="size-[18px]" strokeWidth={2.5} />
            )}
        </button>
    );

    return (
        <Card className="w-full max-w-md gap-0 rounded-none border-2 border-primary bg-card py-0 shadow-[10px_10px_0_0_var(--color-primary)]">

            <div className="border-b-2 border-primary bg-primary px-7 py-2.5 font-mono text-xs font-bold text-primary-foreground">
                New account
            </div>

            <CardHeader className="gap-3 px-7 pb-0 pt-7">
                <CardTitle className="text-[2.75rem] font-black uppercase leading-[0.92] tracking-tighter">
                    Create an account
                </CardTitle>
                <CardDescription className="font-mono text-sm leading-relaxed text-foreground/70">
                    Fill in the details below. We'll email you a code to verify your address.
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

                <form id="signup-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
                    <FieldGroup className="gap-5">
                        <Controller
                            name="username"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid} className="gap-2">
                                    <FieldLabel htmlFor="signup-username" className={labelClass}>
                                        Username
                                    </FieldLabel>
                                    <div className={wrapperClass}>
                                        <User className={iconClass} strokeWidth={2.5} />
                                        <Input
                                            {...field}
                                            id="signup-username"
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
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid} className="gap-2">
                                    <FieldLabel htmlFor="signup-email" className={labelClass}>
                                        Email
                                    </FieldLabel>
                                    <div className={wrapperClass}>
                                        <Mail className={iconClass} strokeWidth={2.5} />
                                        <Input
                                            {...field}
                                            id="signup-email"
                                            type="email"
                                            autoComplete="email"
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
                                    <FieldLabel htmlFor="signup-password" className={labelClass}>
                                        Password
                                    </FieldLabel>
                                    <div className={wrapperClass}>
                                        <Lock className={iconClass} strokeWidth={2.5} />
                                        <Input
                                            {...field}
                                            id="signup-password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            aria-invalid={fieldState.invalid}
                                            className={`${inputClass} pr-14`}
                                        />
                                        {renderToggle(showPassword, setShowPassword, "password")}
                                    </div>
                                    {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
                                </Field>
                            )}
                        />

                        <Controller
                            name="repass"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid} className="gap-2">
                                    <FieldLabel htmlFor="signup-repass" className={labelClass}>
                                        Repeat password
                                    </FieldLabel>
                                    <div className={wrapperClass}>
                                        <Lock className={iconClass} strokeWidth={2.5} />
                                        <Input
                                            {...field}
                                            id="signup-repass"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            aria-invalid={fieldState.invalid}
                                            className={`${inputClass} pr-14`}
                                        />
                                        {renderToggle(showPassword, setShowPassword, "repeated password")}
                                    </div>
                                    {fieldState.invalid && <FieldError>{fieldState.error?.message}</FieldError>}
                                </Field>
                            )}
                        />

                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="mt-1 h-14 w-full rounded-none border-2 border-primary bg-primary font-mono text-base font-black uppercase tracking-wide text-primary-foreground shadow-[6px_6px_0_0_var(--color-muted-foreground)] transition-[transform,box-shadow,background-color,color] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-background hover:text-primary hover:shadow-[8px_8px_0_0_var(--color-primary)] active:translate-x-1.5 active:translate-y-1.5 active:shadow-none disabled:opacity-60 motion-reduce:transition-none"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" strokeWidth={3} />
                                    Creating account…
                                </>
                            ) : (
                                "Create account"
                            )}
                        </Button>
                    </FieldGroup>
                </form>
            </CardContent>

            <CardFooter className="justify-between gap-3 border-t-2 border-primary px-7 py-4 font-mono text-sm">
                <span>Already have an account?</span>
                <button
                    type="button"
                    className="px-1 font-bold underline decoration-2 underline-offset-4 hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-none"
                    onClick={() => onChange("login")}
                >
                    Log in
                </button>
            </CardFooter>
        </Card>
    );
};