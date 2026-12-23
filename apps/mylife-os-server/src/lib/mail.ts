import { env } from "../config/config.env";
import { EmailHelper, type MailOptionsDto } from "../utils/util.email";
import type { Locale } from "@/server/packages/locale/common";
import {
    getAuthMailText,
    getAuthNoticeMailText,
    type AuthMailKind,
    type AuthNoticeMailKind,
} from "../locales/auth/locale.auth.mail";

const APP_NAME = "MyLife OS";

/**
 * Fixed colours for email HTML. Email clients cannot read the app's CSS variables,
 * so these copy the default "terra" palette (apps/mylife-os-web/theme/palettes.ts).
 */
const MAIL_COLORS = {
    bg: "#FAF5F0",
    surface: "#FFFFFF",
    ink: "#34211A",
    muted: "#7D6558",
    line: "#EADFD5",
    brand: "#B8602F",
    soft: "#F6E4D6",
} as const;

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

export type AuthCodeMailParams = {
    kind: AuthMailKind;
    to: string;
    code: string;
    /** How long the code is valid, shown in the email. Pass the real TTL. */
    ttlSeconds: number;
    locale?: Locale;
};

/** Text shared by every auth email layout. */
type MailLayoutText = {
    lang: string;
    subject: string;
    heading: string;
    intro: string;
    ignore: string;
    footer: string;
};

export type AuthNoticeMailParams = {
    kind: AuthNoticeMailKind;
    to: string;
    locale?: Locale;
};

export class MailServices {

    /** The shared email frame. `middle` is HTML placed between the intro and the "ignore" line. */
    private static layout(text: MailLayoutText, to: string, middle: string): MailOptionsDto {
        const c = MAIL_COLORS;

        const html = `<!DOCTYPE html>
<html lang="${text.lang}">
<body style="margin:0;padding:0;background:${c.bg};">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px;font-family:'Noto Sans Lao','Outfit',Arial,sans-serif;color:${c.ink};">
    <div style="font-size:20px;font-weight:700;margin-bottom:16px;">${APP_NAME}</div>
    <div style="background:${c.surface};border:1px solid ${c.line};border-radius:16px;padding:28px;">
      <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;">${escapeHtml(text.heading)}</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">${escapeHtml(text.intro)}</p>
${middle}      <p style="margin:0;font-size:13px;line-height:1.6;color:${c.muted};">${escapeHtml(text.ignore)}</p>
    </div>
    <p style="margin:16px 0 0;font-size:12px;color:${c.muted};text-align:center;">${escapeHtml(text.footer)}</p>
  </div>
</body>
</html>`;

        return EmailHelper.mailOptions({
            from: `${APP_NAME} <${env("EMAIL_ADDRESS")}>`,
            to,
            subject: text.subject,
            html,
        });
    }

    /** Builds the email for a one-time auth code (device verification, sign-in, password reset or registration). */
    public static authCodeEmail(params: AuthCodeMailParams): MailOptionsDto {
        const minutes = Math.max(1, Math.round(params.ttlSeconds / 60));
        const text = getAuthMailText(params.locale, params.kind, { minutes });
        const c = MAIL_COLORS;
        const code = escapeHtml(params.code);

        const middle = `      <div style="background:${c.soft};border-radius:12px;padding:16px;text-align:center;">
        <div style="font-size:12px;color:${c.muted};margin-bottom:6px;">${escapeHtml(text.codeLabel)}</div>
        <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:${c.brand};">${code}</div>
      </div>
      <p style="margin:20px 0 8px;font-size:14px;line-height:1.6;">${escapeHtml(text.expires)}</p>
`;

        return this.layout(text, params.to, middle);
    }

    /** Builds an auth notice email without a code (e.g. "you already have an account"). */
    public static authNoticeEmail(params: AuthNoticeMailParams): MailOptionsDto {
        return this.layout(getAuthNoticeMailText(params.locale, params.kind), params.to, "");
    }
}
