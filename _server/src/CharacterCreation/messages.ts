import { CHARACTER_AGE, CHARACTER_NAME } from "@/shared";

export const messages = {
    loginAgain: "Please log in again",
    somethingWentWrong: "Something went wrong, try again",
    tooManyAttempts: "Too many attempts, wait a moment",
    sessionExpired: "Your session expired, please reconnect",
    firstName: `First name must be ${CHARACTER_NAME.min}-${CHARACTER_NAME.max} letters`,
    lastName: `Last name must be ${CHARACTER_NAME.min}-${CHARACTER_NAME.max} letters`,
    age: `Age must be ${CHARACTER_AGE.min}-${CHARACTER_AGE.max}`,
    gender: "Choose gender",
    appearance: "Invalid appearance data",
    kickReason: "Too many invalid requests",
};