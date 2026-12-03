import { env } from "cloudflare:workers";

interface ResendEnvironment {
    RESEND_API_KEY?: string;
}

export type AuthEmailPurpose =
    | "register"
    | "resend-verification"
    | "password-reset";

interface SendAuthEmailOptions {
    to: string;
    displayName: string;
    code: string;
    purpose: AuthEmailPurpose;
}

const SENDER_EMAIL = "no-reply@pipi.com.vn";
const SENDER_NAME = "Pi Market Cộng Đồng";

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function isResendConfigured(): boolean {
    const runtime = env as unknown as ResendEnvironment;

    return Boolean(runtime.RESEND_API_KEY);
}

export async function sendAuthEmail({
    to,
    displayName,
    code,
    purpose,
}: SendAuthEmailOptions): Promise<boolean> {
    const runtime = env as unknown as ResendEnvironment;
    const apiKey = runtime.RESEND_API_KEY;

    if (!apiKey) {
        console.error("Resend API key is not configured.");
        return false;
    }

    // Chỉ chấp nhận OTP gồm đúng 6 chữ số.
    if (!/^\d{6}$/.test(code)) {
        console.error("Invalid authentication OTP format.");
        return false;
    }

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
        console.error("Invalid recipient email address.");
        return false;
    }

    const safeName = escapeHtml(displayName);

    let subject: string;
    let purposeText: string;
    let codeLabel: string;

    switch (purpose) {
        case "password-reset":
            subject = "Mã khôi phục mật khẩu Pi Market Cộng Đồng";
            purposeText =
                "Bạn đã yêu cầu khôi phục mật khẩu tài khoản Pi Market Cộng Đồng.";
            codeLabel = "Mã khôi phục mật khẩu của bạn là:";
            break;

        case "resend-verification":
            subject = "Mã xác minh Pi Market Cộng Đồng";
            purposeText =
                "Bạn đã yêu cầu gửi lại mã xác minh tài khoản Pi Market Cộng Đồng.";
            codeLabel = "Mã xác minh email của bạn là:";
            break;

        case "register":
            subject = "Xác minh tài khoản Pi Market Cộng Đồng";
            purposeText =
                "Cảm ơn bạn đã đăng ký tài khoản Pi Market Cộng Đồng.";
            codeLabel = "Mã xác minh email của bạn là:";
            break;

        default:
            console.error("Unsupported authentication email purpose.");
            return false;
    }

    const text =
        `Xin chào ${displayName}.\n\n` +
        `${purposeText}\n\n` +
        `${codeLabel} ${code}\n\n` +
        "Mã có hiệu lực trong 10 phút.\n" +
        "Không chia sẻ mã này với bất kỳ ai.\n\n" +
        "Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email.\n\n" +
        "Pi Market Cộng Đồng";

    const html = `
        <!DOCTYPE html>
        <html lang="vi">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${escapeHtml(subject)}</title>
        </head>
        <body style="margin:0;padding:24px;background:#F7F8FC;font-family:Arial,sans-serif;color:#302052">
            <div style="max-width:600px;margin:auto;padding:28px;background:#FFFFFF;border-radius:16px">
                <h2 style="text-align:center;color:#392267">
                    PI MARKET CỘNG ĐỒNG
                </h2>

                <p>Xin chào ${safeName},</p>

                <p>${purposeText}</p>

                <p>${codeLabel}</p>

                <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:20px;background:#FFF0CC;text-align:center;border-radius:12px;color:#392267">
                    ${code}
                </div>

                <p>
                    Mã có hiệu lực trong
                    <strong>10 phút</strong>.
                </p>

                <p>
                    Không chia sẻ mã này với bất kỳ ai.
                </p>

                <p>
                    Nếu bạn không thực hiện yêu cầu này,
                    hãy bỏ qua email.
                </p>

                <hr style="border:none;border-top:1px solid #EEEEEE;margin:24px 0">

                <p style="text-align:center;color:#777777;font-size:13px">
                    Pi Market Cộng Đồng
                </p>
            </div>
        </body>
        </html>
    `;

    try {
        const response = await fetch(
            "https://api.resend.com/emails",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: `${SENDER_NAME} <${SENDER_EMAIL}>`,
                    to: [to.trim().toLowerCase()],
                    subject,
                    text,
                    html,
                }),
            },
        );

        if (!response.ok) {
            const errorText = await response.text();

            console.error(
                "Resend email error:",
                response.status,
                errorText,
            );

            return false;
        }

        return true;
    } catch (error) {
        console.error("Resend request failed:", error);
        return false;
    }
}