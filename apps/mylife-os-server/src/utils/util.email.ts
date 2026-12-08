import * as nodemailer from "nodemailer";
import { env } from "../config/config.env";

export interface MailOptionsDto {
    from: string;
    to: string;
    subject: string;
    html: string;
}

export class EmailHelper {
    public static transporter() {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: env('EMAIL_ADDRESS'),
                pass: env('EMAIL_PASSWORD'),
            },
        });
        return transporter;
    }

    public static mailOptions({ from, to, subject, html }: MailOptionsDto): MailOptionsDto {
        return {
            from,
            to,
            subject,
            html
        }
    }
}