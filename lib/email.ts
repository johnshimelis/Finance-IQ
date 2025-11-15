import nodemailer from 'nodemailer';

/**
 * Creates a nodemailer transporter configured for Google SMTP
 * Uses environment variables for credentials
 */
export function createEmailTransporter() {
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  const smtpSecure = process.env.SMTP_SECURE === 'true';

  if (!smtpUser || !smtpPassword) {
    throw new Error(
      'SMTP credentials not configured. Please set SMTP_USER and SMTP_PASSWORD environment variables.'
    );
  }

  return nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure, // true for 465, false for other ports
    auth: {
      user: smtpUser,
      pass: smtpPassword,
    },
    connectionTimeout: 30000, // 30 seconds
    greetingTimeout: 30000, // 30 seconds
    socketTimeout: 30000, // 30 seconds
    tls: {
      rejectUnauthorized: false,
    },
  });
}

/**
 * Verifies SMTP connection with timeout
 */
export async function verifyEmailConnection(
  transporter: nodemailer.Transporter
): Promise<boolean> {
  try {
    await Promise.race([
      transporter.verify(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('SMTP verification timeout')), 30000)
      ),
    ]);
    return true;
  } catch (error) {
    console.error('[Email] SMTP verification failed:', error);
    return false;
  }
}

/**
 * Sends an email with retry logic
 */
export async function sendEmailWithRetry(
  transporter: nodemailer.Transporter,
  mailOptions: nodemailer.SendMailOptions,
  retries = 2
): Promise<nodemailer.SentMessageInfo> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await transporter.sendMail(mailOptions);
      return result;
    } catch (error: any) {
      if (attempt === retries) {
        throw error;
      }
      // Wait before retry (exponential backoff)
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw new Error('Failed to send email after retries');
}


