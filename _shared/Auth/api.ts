export enum AuthApiEventNames {
    SignIn = "auth::signIn",
    SignUp = "auth::signUp",
    VerifyEmail = "auth::verifyEmail", 
    Resume = "auth::resume",           
    ResendCode = "auth::resendCode",
}

export type AuthApiSignInData = {
    username: string;
    password: string;
    remember?: boolean;
};

export type AuthApiSignUpData = {
    username: string;
    password: string;
    repass: string;
    email: string;
};