import nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer/index.js";
import { BadRequestException } from "../../exceptions";
import {
  APPLICATION_NAME,
  EMAIL_APP,
  EMAIL_APP_PASSWORD,
} from "../../../config/config";

export const sendEmail = async ({
  to,
  cc,
  bcc,
  subject,
  html,
  attachments = [],
}: Mail.Options): Promise<void> => {
  if (!to && !cc && !bcc) {
    throw new BadRequestException("Invalid recipient");
  }

  if (!(html as string)?.length && !attachments?.length) {
    throw new BadRequestException("Invalid mail content");
  }


  if (!EMAIL_APP || !EMAIL_APP_PASSWORD) {
    throw new BadRequestException("Missing email credentials in env");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: EMAIL_APP,
      pass: EMAIL_APP_PASSWORD,
    },
  });

  try {
    await transporter.verify();
    console.log(" SMTP connection is ready");

    const info = await transporter.sendMail({
      from: `"${APPLICATION_NAME}" <${EMAIL_APP}>`,
      to,
      cc,
      bcc,
      subject,
      html,
      attachments,
    });

    console.log(" Message sent:", info.messageId);
  } catch (error: any) {
    console.log(" EMAIL ERROR:", error?.message || error);
    throw new BadRequestException("Failed to send email");
  }
};