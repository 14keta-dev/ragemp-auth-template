import { render } from '@react-email/render';
import VerifyEmail from './templates/verify-email';
import type { VerifyEmailProps } from './templates/verify-email';

export async function renderVerifyEmail(props: VerifyEmailProps) {
    const el = <VerifyEmail {...props} />;
    const [html, text] = await Promise.all([render(el), render(el, { plainText: true })]);
    return { html, text };
}