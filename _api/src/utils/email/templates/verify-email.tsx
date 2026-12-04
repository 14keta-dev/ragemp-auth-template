import {
  Html, Head, Body, Container, Section, Row, Column, Heading, Text, Preview,
} from '@react-email/components';

export interface VerifyEmailProps {
  username: string;
  code: string;
  expiresInMinutes: number;
}

// Replace with your theme colors (hex only: email clients don't support CSS variables)
const colors = {
  page: '#000000',
  card: '#0a0a0a',
  foreground: '#fafafa',
  muted: '#a3a3a3',
  primary: '#fafafa',
  primaryForeground: '#0a0a0a',
};

const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace";
const sans = 'Arial, Helvetica, sans-serif';
const border = `2px solid ${colors.primary}`;

export default function VerifyEmail({ username, code, expiresInMinutes }: VerifyEmailProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Your verification code is {code}</Preview>
      <Body style={{ margin: 0, padding: '32px 16px', backgroundColor: colors.page, color: colors.foreground }}>
        <Container
          style={{
            maxWidth: 448,
            backgroundColor: colors.card,
            borderTop: border,
            borderLeft: border,
            // Thick edges stand in for the offset shadow, which many email clients drop
            borderRight: `10px solid ${colors.primary}`,
            borderBottom: `10px solid ${colors.primary}`,
          }}
        >
          <Section style={{ backgroundColor: colors.primary, padding: '10px 28px' }}>
            <Text style={{ margin: 0, fontFamily: mono, fontSize: 12, fontWeight: 'bold', color: colors.primaryForeground }}>
              Keta Super RP Server
            </Text>
          </Section>

          <Section style={{ padding: '28px 28px 0' }}>
            <Heading
              as="h1"
              style={{
                margin: '0 0 16px', fontFamily: sans, fontSize: 40, lineHeight: '38px',
                fontWeight: 900, letterSpacing: -2, textTransform: 'uppercase', color: colors.foreground,
              }}
            >
              Verify your email
            </Heading>
            <Text style={{ margin: 0, fontFamily: mono, fontSize: 14, lineHeight: '22px', color: colors.muted }}>
              Hi {username}, enter this code to finish creating your account.
            </Text>
          </Section>

          <Section style={{ padding: '28px 28px 0' }}>
            <Section style={{ border, padding: '18px 8px', textAlign: 'center' }}>
              <Text
                style={{
                  margin: 0, paddingLeft: 10, fontFamily: mono, fontSize: 36, lineHeight: '44px',
                  fontWeight: 'bold', letterSpacing: 10, color: colors.foreground,
                }}
              >
                {code}
              </Text>
            </Section>
          </Section>

          <Section style={{ padding: '24px 28px 32px' }}>
            <Section style={{ border }}>
              <Row>
                <Column
                  style={{
                    width: 40, backgroundColor: colors.primary, color: colors.primaryForeground,
                    textAlign: 'center', fontFamily: mono, fontSize: 18, fontWeight: 'bold',
                  }}
                >
                  i
                </Column>
                <Column style={{ padding: '10px 12px', fontFamily: mono, fontSize: 13, lineHeight: '18px', color: colors.foreground }}>
                  This code expires in <strong>{expiresInMinutes} minutes</strong>.
                </Column>
              </Row>
            </Section>
          </Section>

          <Section style={{ borderTop: border, padding: '16px 28px' }}>
            <Text style={{ margin: 0, fontFamily: mono, fontSize: 12, lineHeight: '18px', color: colors.muted }}>
              Didn't create an account? You can ignore this email. Never share this code with anyone.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}


VerifyEmail.PreviewProps = {
  username: "Nikita",
  code: "482913",
  expiresInMinutes: 10,
} satisfies VerifyEmailProps;