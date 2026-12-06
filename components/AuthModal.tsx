"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type AuthModalProps = {
    onClose: () => void;
    onAuthenticated?: () => void;
};

type AuthMode =
    | "login"
    | "register"
    | "verify"
    | "forgot"
    | "verify-reset"
    | "reset";

type ApiResponse = {
    success?: boolean;
    message?: string;
    error?: string;
    emailSent?: boolean;
    code?: string;
};

export default function AuthModal({
    onClose,
    onAuthenticated,
}: AuthModalProps) {
    const [mode, setMode] = useState<AuthMode>("login");
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const clearMessages = () => {
        setMessage("");
        setError("");
    };

    async function submitRequest(
        endpoint: string,
        body: Record<string, string>
    ): Promise<ApiResponse | null> {
        setLoading(true);
        clearMessages();

        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            });

            const data = (await response.json().catch(() => ({}))) as ApiResponse;

            // Tài khoản chưa xác minh là một trạng thái cần xử lý riêng:
            // trả dữ liệu về handleLogin để tự mở màn hình nhập OTP.
            if (!response.ok && data.code === "EMAIL_NOT_VERIFIED") {
                return data;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || data.error || "Yêu cầu không thành công."
                );
            }

            setMessage(data.message || "Thao tác thành công.");
            return data;
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Có lỗi xảy ra. Vui lòng thử lại."
            );
            return null;
        } finally {
            setLoading(false);
        }
    }

    function updateOTP(value: string) {
        setCode(value.replace(/\D/g, "").slice(0, 6));
    }

    async function handleRegister(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const cleanName = displayName.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2 || cleanName.length > 100) {
            setError("Tên hiển thị phải từ 2 đến 100 ký tự.");
            return;
        }

        if (password.length < 12 || password.length > 128) {
            setError("Mật khẩu phải từ 12 đến 128 ký tự.");
            return;
        }

        setEmail(cleanEmail);

        const result = await submitRequest("/api/auth/register", {
            displayName: cleanName,
            email: cleanEmail,
            password,
        });

        if (result) {
            setMode("verify");
            setCode("");

            if (result.emailSent === false) {
                setMessage(
                    result.message ||
                    "Tài khoản đã được tạo nhưng email chưa gửi được. Vui lòng chọn Gửi lại mã xác thực."
                );
            }
        }
    }

    async function handleVerify(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!/^\d{6}$/.test(code)) {
            setError("Vui lòng nhập đầy đủ 6 chữ số OTP.");
            return;
        }

        const result = await submitRequest("/api/auth/verify-email", {
            email: email.trim().toLowerCase(),
            code,
        });

        if (result) {
            setMode("login");
            setCode("");
            setPassword("");
            setMessage(
                result.message || "Email đã được xác minh. Bạn có thể đăng nhập."
            );
        }
    }

    async function handleResendCode() {
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanEmail) {
            setError("Vui lòng nhập địa chỉ email cần xác minh.");
            return;
        }

        setEmail(cleanEmail);
        setCode("");

        await submitRequest("/api/auth/resend-verification", {
            email: cleanEmail,
        });
    }

    async function handleForgotPassword(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const cleanEmail = email.trim().toLowerCase();
        setEmail(cleanEmail);

        const result = await submitRequest("/api/auth/forgot-password", {
            email: cleanEmail,
        });

        if (result) {
            setMode("verify-reset");
            setCode("");
        }
    }

    async function handleVerifyReset(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!/^\d{6}$/.test(code)) {
            setError("Vui lòng nhập đầy đủ 6 chữ số OTP.");
            return;
        }

        const result = await submitRequest("/api/auth/verify-reset-code", {
            email: email.trim().toLowerCase(),
            code,
        });

        if (result) {
            setMode("reset");
        }
    }

    async function handleResetPassword(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const result = await submitRequest("/api/auth/reset-password", {
            email: email.trim().toLowerCase(),
            newPassword,
        });

        if (result) {
            setMode("login");
            setPassword("");
            setNewPassword("");
            setCode("");
        }
    }

    async function handleLogin(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const cleanEmail = email.trim().toLowerCase();
        setEmail(cleanEmail);

        const result = await submitRequest("/api/auth/login", {
            email: cleanEmail,
            password,
        });

        if (result?.code === "EMAIL_NOT_VERIFIED") {
            setMode("verify");
            setCode("");
            setPassword("");
            setMessage("");
            setError(
                result.message ||
                "Email của tài khoản chưa được xác minh. Hãy nhập mã OTP hoặc gửi lại mã xác thực."
            );
            return;
        }

        if (result?.success === true) {
            onAuthenticated?.();
        }
    }

    const inputClass =
        "w-full rounded-xl border border-[#DED4EC] bg-white px-4 py-3 text-sm text-[#302052] outline-none transition focus:border-[#D9AD55] focus:ring-2 focus:ring-[#D9AD55]/20";

    const buttonClass =
        "w-full rounded-xl bg-[#302052] px-5 py-3 font-bold text-white transition hover:bg-[#46316D] disabled:cursor-not-allowed disabled:opacity-50";

    const otpInputClass =
        "w-full rounded-xl border border-[#DED4EC] bg-white px-4 py-4 text-center text-3xl font-black tracking-[0.45em] text-[#302052] outline-none transition focus:border-[#D9AD55] focus:ring-2 focus:ring-[#D9AD55]/20";

    function renderOTPInput() {
        return (
            <input
                type="text"
                name="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                enterKeyHint="done"
                placeholder="000000"
                aria-label="Mã xác minh gồm 6 chữ số"
                className={otpInputClass}
                value={code}
                onChange={(e) => updateOTP(e.target.value)}
                maxLength={6}
                minLength={6}
                required
            />
        );
    }

    function renderForm() {
        switch (mode) {
            case "login":
                return (
                    <>
                        <h2 className="text-2xl font-black text-[#302052]">
                            Đăng nhập
                        </h2>

                        <p className="mt-2 text-sm text-[#625D70]">
                            Đăng nhập vào Pi Market Cộng Đồng.
                        </p>

                        <form onSubmit={handleLogin} className="mt-6 space-y-4">
                            <input
                                type="email"
                                placeholder="Địa chỉ email"
                                className={inputClass}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />

                            <input
                                type="password"
                                placeholder="Mật khẩu"
                                className={inputClass}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="submit"
                                className={buttonClass}
                                disabled={loading}
                            >
                                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                            </button>
                        </form>

                        <div className="mt-4 flex flex-col gap-3 text-sm">
                            <button
                                type="button"
                                onClick={() => {
                                    clearMessages();
                                    setMode("forgot");
                                }}
                                className="text-left font-semibold text-[#8C641F] hover:underline"
                            >
                                Quên mật khẩu?
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    clearMessages();
                                    setMode("register");
                                }}
                                className="text-left font-semibold text-[#302052] hover:underline"
                            >
                                Chưa có tài khoản? Đăng ký
                            </button>
                        </div>
                    </>
                );

            case "register":
                return (
                    <>
                        <h2 className="text-2xl font-black text-[#302052]">
                            Đăng ký tài khoản
                        </h2>

                        <p className="mt-2 text-sm text-[#625D70]">
                            Tạo tài khoản Pi Market Cộng Đồng bằng thông tin của bạn.
                        </p>

                        <form onSubmit={handleRegister} className="mt-6 space-y-4">
                            <input
                                type="text"
                                placeholder="Tên hiển thị (2–100 ký tự)"
                                className={inputClass}
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                minLength={2}
                                maxLength={100}
                                autoComplete="name"
                                required
                            />

                            <input
                                type="email"
                                placeholder="Địa chỉ email"
                                className={inputClass}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />

                            <input
                                type="password"
                                placeholder="Mật khẩu (12–128 ký tự)"
                                className={inputClass}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                minLength={12}
                                maxLength={128}
                                autoComplete="new-password"
                                required
                            />

                            <p className="text-xs leading-5 text-[#777184]">
                                Hãy sử dụng mật khẩu dài, khó đoán và không dùng
                                lại mật khẩu của tài khoản khác.
                            </p>

                            <button
                                type="submit"
                                className={buttonClass}
                                disabled={loading}
                            >
                                {loading ? "Đang đăng ký..." : "Đăng ký"}
                            </button>
                        </form>

                        <button
                            type="button"
                            onClick={() => {
                                clearMessages();
                                setMode("login");
                            }}
                            className="mt-4 text-sm font-semibold text-[#302052] hover:underline"
                        >
                            ← Quay lại đăng nhập
                        </button>
                    </>
                );

            case "verify":
                return (
                    <>
                        <h2 className="text-2xl font-black text-[#302052]">
                            Xác thực email
                        </h2>

                        <p className="mt-2 text-sm text-[#625D70]">
                            Hãy xác minh địa chỉ email của tài khoản:
                        </p>

                        <p className="mt-2 break-all rounded-lg bg-[#EEE8F6] p-3 text-sm font-semibold text-[#302052]">
                            {email}
                        </p>

                        <p className="mt-4 text-sm text-[#625D70]">
                            Mở email, lấy mã OTP gồm 6 chữ số và nhập vào ô bên dưới.
                            Mã có hiệu lực trong 10 phút.
                        </p>

                        <form onSubmit={handleVerify} className="mt-6 space-y-4">
                            {renderOTPInput()}

                            <p className="text-center text-xs text-[#777184]">
                                Chỉ nhập chữ số. Có thể dán mã hoặc dùng tính năng
                                tự động điền OTP của thiết bị.
                            </p>

                            <button
                                type="submit"
                                className={buttonClass}
                                disabled={loading || code.length !== 6}
                            >
                                {loading ? "Đang xác thực..." : "Xác thực email"}
                            </button>
                        </form>

                        <div className="mt-4 flex flex-col gap-3">
                            <button
                                type="button"
                                onClick={handleResendCode}
                                disabled={loading}
                                className="text-left text-sm font-semibold text-[#8C641F] hover:underline disabled:opacity-50"
                            >
                                {loading ? "Đang xử lý..." : "Gửi lại mã xác thực"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    clearMessages();
                                    setCode("");
                                    setMode("login");
                                }}
                                className="text-left text-sm font-semibold text-[#302052] hover:underline"
                            >
                                ← Quay lại đăng nhập
                            </button>
                        </div>
                    </>
                );

            case "forgot":
                return (
                    <>
                        <h2 className="text-2xl font-black text-[#302052]">
                            Quên mật khẩu
                        </h2>

                        <p className="mt-2 text-sm text-[#625D70]">
                            Nhập email để nhận mã đặt lại mật khẩu.
                        </p>

                        <form
                            onSubmit={handleForgotPassword}
                            className="mt-6 space-y-4"
                        >
                            <input
                                type="email"
                                placeholder="Địa chỉ email"
                                className={inputClass}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />

                            <button
                                type="submit"
                                className={buttonClass}
                                disabled={loading}
                            >
                                {loading ? "Đang gửi..." : "Gửi mã xác thực"}
                            </button>
                        </form>

                        <button
                            type="button"
                            onClick={() => {
                                clearMessages();
                                setMode("login");
                            }}
                            className="mt-4 text-sm font-semibold text-[#302052] hover:underline"
                        >
                            ← Quay lại đăng nhập
                        </button>
                    </>
                );

            case "verify-reset":
                return (
                    <>
                        <h2 className="text-2xl font-black text-[#302052]">
                            Xác thực mã đặt lại
                        </h2>

                        <p className="mt-2 text-sm text-[#625D70]">
                            Nhập mã OTP gồm 6 chữ số gửi đến email của bạn.
                        </p>

                        <form
                            onSubmit={handleVerifyReset}
                            className="mt-6 space-y-4"
                        >
                            {renderOTPInput()}

                            <button
                                type="submit"
                                className={buttonClass}
                                disabled={loading || code.length !== 6}
                            >
                                {loading ? "Đang xác thực..." : "Xác thực mã"}
                            </button>
                        </form>

                        <button
                            type="button"
                            onClick={() => {
                                clearMessages();
                                setMode("login");
                            }}
                            className="mt-4 text-sm font-semibold text-[#302052] hover:underline"
                        >
                            ← Quay lại đăng nhập
                        </button>
                    </>
                );

            case "reset":
                return (
                    <>
                        <h2 className="text-2xl font-black text-[#302052]">
                            Đặt lại mật khẩu
                        </h2>

                        <p className="mt-2 text-sm text-[#625D70]">
                            Tạo mật khẩu mới cho tài khoản.
                        </p>

                        <form
                            onSubmit={handleResetPassword}
                            className="mt-6 space-y-4"
                        >
                            <input
                                type="email"
                                className={inputClass}
                                value={email}
                                readOnly
                            />

                            <input
                                type="password"
                                placeholder="Mật khẩu mới (12–128 ký tự)"
                                className={inputClass}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                minLength={12}
                                maxLength={128}
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="submit"
                                className={buttonClass}
                                disabled={loading}
                            >
                                {loading ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
                            </button>
                        </form>
                    </>
                );
        }
    }

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-md rounded-3xl bg-[#F7F4FA] p-6 shadow-2xl sm:p-8"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng"
                    className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#EEE8F6] text-xl font-bold text-[#302052] hover:bg-[#E5DFED]"
                >
                    ×
                </button>

                <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF0CC] text-3xl font-black text-[#302052]">
                        π
                    </div>

                    <div>
                        <div className="font-black text-[#302052]">
                            PI MARKET
                        </div>

                        <div className="text-xs font-bold tracking-widest text-[#8C641F]">
                            CỘNG ĐỒNG
                        </div>
                    </div>
                </div>

                {renderForm()}

                {message && (
                    <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="mt-6 border-t border-[#E5DFED] pt-4 text-center text-xs leading-5 text-[#777184]">
                    Pi Market Cộng Đồng
                    <br />
                    Kết nối – Giao thương – Chia sẻ
                </div>
            </div>
        </div>
    );
}
