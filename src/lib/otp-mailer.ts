import nodemailer from "nodemailer";

export interface SendOtpEmailResult {
  sent: boolean;
  error?: string;
}

/**
 * Sends a 6-digit verification OTP directly via Gmail SMTP (smtp.gmail.com:465).
 * Requires GMAIL_APP_PASSWORD in environment (.env.local or Vercel Env Vars).
 * GMAIL_USER defaults to codewithansh00@gmail.com if omitted.
 */
export async function sendOtpEmailViaGmail(params: {
  to: string;
  otpCode: string;
  purpose: "login" | "signup";
  provider: "google" | "apple";
}): Promise<SendOtpEmailResult> {
  const gmailUser = (process.env.GMAIL_USER ?? "codewithansh00@gmail.com").trim();
  const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, "").trim();

  if (!gmailUser || !gmailAppPassword) {
    return {
      sent: false,
      error:
        "Gmail OTP sender is not configured yet. Add GMAIL_APP_PASSWORD to .env.local (Google Account → Security → App Passwords) and restart the server.",
    };
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  const actionLabel = params.purpose === "signup" ? "Sign Up" : "Log In";
  const subject = `${params.otpCode} is your AI Ka Istemaal (AKI) ${actionLabel} OTP`;

  const text = [
    `AI Ka Istemaal (AKI) — ${actionLabel} Verification`,
    "",
    `Your 6-digit verification OTP is: ${params.otpCode}`,
    "",
    "This code expires in 10 minutes. Do not share this OTP with anyone.",
    "If you did not request this code, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#090612; color:#F7F1E7; padding:32px 20px;">
      <div style="max-width:480px; margin:0 auto; background:#151026; border:1px solid rgba(192,132,252,0.28); border-radius:20px; padding:28px;">
        <div style="font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#E6D3B8; font-weight:700;">
          AI KA ISTEMAAL (AKI) • ${actionLabel.toUpperCase()} OTP
        </div>
        <h2 style="margin:10px 0 6px; font-size:22px; color:#FAF5EE;">Verify your ${params.provider === "apple" ? "Apple" : "Google"} email</h2>
        <p style="margin:0 0 20px; font-size:13px; line-height:1.6; color:#CCBEA8;">
          Use the 6-digit verification code below to complete your ${actionLabel.toLowerCase()} on AI Ka Istemaal. This code expires in 10 minutes.
        </p>
        <div style="text-align:center; background:#090612; border:1px solid rgba(168,85,247,0.45); border-radius:14px; padding:18px; margin-bottom:20px;">
          <span style="font-family:monospace; font-size:32px; font-weight:900; letter-spacing:8px; color:#FAF5EE;">
            ${params.otpCode}
          </span>
        </div>
        <p style="margin:0; font-size:11px; color:#938470;">
          Never share this OTP with anyone. If you did not request this verification, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"AI Ka Istemaal (AKI)" <${gmailUser}>`,
      to: params.to,
      subject,
      text,
      html,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "SMTP delivery failed";
    return {
      sent: false,
      error: `Failed to send OTP email via Gmail SMTP: ${msg}`,
    };
  }
}
