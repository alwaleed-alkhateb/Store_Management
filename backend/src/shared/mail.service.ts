import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { env } from '../config/env';

@Injectable()
export class MailService {
  private readonly logger = new Logger('Mail');
  private transporter?: nodemailer.Transporter;

  private getTransporter() {
    if (!env.smtp.host) return null;
    this.transporter ??= nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
    return this.transporter;
  }

  async send(m: { to: string; subject: string; text: string }) {
    const t = this.getTransporter();
    if (!t) {
      // No SMTP configured: print the mail so the reset code can still be read during development
      this.logger.log(`[mail not configured] To: ${m.to}\nSubject: ${m.subject}\n${m.text}`);
      return;
    }
    await t.sendMail({ from: env.smtp.from, to: m.to, subject: m.subject, text: m.text });
  }
}
