import * as nodemailer from "nodemailer";
import { env } from "../config/config.env";

export interface MailOptionsDto {
    from: string;
    to: string;
    subject: string;
    html: string;
}

/** In milliseconds. Without them nodemailer waits up to 2 minutes to connect, and 10 minutes for an answer. */
export const MAIL_TIME_LIMITS = {
    dnsTimeout: 10_000,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000, // without any activity
} as const;

export class EmailHelper {
    public static transporter() {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            ...MAIL_TIME_LIMITS,
            auth: {
                user: env('EMAIL_ADDRESS'),
                pass: env('EMAIL_PASSWORD'),
            },
        });
        return transporter;
    }

    public static mailOptions(option: MailOptionsDto): MailOptionsDto {
        return { ...option }
    }
}