"use client";

import { useEffect, useState } from "react";
import AuthModal from "@/components/AuthModal";
import BuyerCenter from "@/components/buyer/BuyerCenter";

interface AccountUser {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    email: string | null;
    emailVerified: boolean;
    accountStatus: string;
    roles: string[];
}

interface AccountResponse {
    success: boolean;
    authenticated: boolean;
    user: AccountUser | null;
    session?: {
        expiresAt: string;
    };
}

type AccountState =
    | { status: "loading" }
    | { status: "anonymous" }
    | { status: "error"; message: string }
    | {
          status: "authenticated";
          user: AccountUser;
          session: { expiresAt: string };
      };

function isAccountResponse(value: unknown): value is AccountResponse {
    if (typeof value !== "object" || value === null) return false;

    const response = value as Partial<AccountResponse>;

    if (
        typeof response.success !== "boolean" ||
        typeof response.authenticated !== "boolean"
    ) {
        return false;
    }

    if (!response.authenticated) {
        return response.user === null;
    }

    const user = response.user;
    const session = response.session;

    return (
        typeof user === "object" &&
        user !== null &&
        typeof user.id === "string" &&
        typeof user.displayName === "string" &&
        (typeof user.avatarUrl === "string" || user.avatarUrl === null) &&
        (typeof user.email === "string" || user.email === null) &&
        typeof user.emailVerified === "boolean" &&
        typeof user.accountStatus === "string" &&
        Array.isArray(user.roles) &&
        user.roles.every((role) => typeof role === "string") &&
        typeof session === "object" &&
        session !== null &&
        typeof session.expiresAt === "string"
    );
}

const roleLabels: Record<string, string> = {
    customer: "Người mua",
    seller_pending: "Người bán chờ duyệt",
    seller: "Người bán",
    admin: "Quản trị viên",
    super_admin: "Super Admin",
};

function formatDate(value: string): string {
    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? new Date(timestamp).toLocaleString("vi-VN")
        : "Không xác định";
}

export default function AccountPage() {
    const [accountState, setAccountState] = useState<AccountState>({
        status: "loading",
    });
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    useEffect(() => {
        let isActive = true;

        async function loadAccount() {
            try {
                const response = await fetch("/me", {
                    method: "GET",
                    cache: "no-store",
                });
                const data: unknown = await response.json();

                if (!response.ok || !isAccountResponse(data) || !data.success) {
                    throw new Error("Không thể tải thông tin tài khoản.");
                }

                if (!isActive) return;

                if (
                    !data.authenticated ||
                    !data.user ||
                    !data.session
                ) {
                    setAccountState({ status: "anonymous" });
                    return;
                }

                setAccountState({
                    status: "authenticated",
                    user: data.user,
                    session: data.session,
                });
            } catch {
                if (isActive) {
                    setAccountState({
                        status: "error",
                        message: "Không thể tải thông tin tài khoản. Vui lòng thử lại.",
                    });
                }
            }
        }

        void loadAccount();

        return () => {
            isActive = false;
        };
    }, []);

    async function handleLogout() {
        setIsLoggingOut(true);
        setLogoutError("");

        try {
            const response = await fetch("/logout", {
                method: "POST",
            });
            const data: unknown = await response.json();

            if (
                !response.ok ||
                typeof data !== "object" ||
                data === null ||
                !("success" in data) ||
                data.success !== true
            ) {
                throw new Error("Không thể đăng xuất.");
            }

            window.location.assign("/");
        } catch {
            setLogoutError("Không thể đăng xuất. Vui lòng thử lại.");
            setIsLoggingOut(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a
                    href="/"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Về trang chủ
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        PI MARKET CỘNG ĐỒNG
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Trung tâm thành viên
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Quản lý thông tin tài khoản và các lối vào dành cho thành viên.
                    </p>
                </header>

                {accountState.status === "loading" && (
                    <section
                        className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6"
                        aria-live="polite"
                    >
                        <p className="text-sm text-[#625D70]">
                            Đang tải thông tin tài khoản…
                        </p>
                    </section>
                )}

                {accountState.status === "error" && (
                    <section
                        className="mt-6 rounded-2xl border border-red-200 bg-white p-6"
                        role="alert"
                    >
                        <p className="text-sm text-red-700">
                            {accountState.message}
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-4 rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#46316D]"
                        >
                            Thử lại
                        </button>
                    </section>
                )}

                {accountState.status === "anonymous" && (
                    <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                        <h2 className="text-lg font-extrabold text-[#302052]">
                            Vui lòng đăng nhập
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-[#625D70]">
                            Đăng nhập để xem thông tin tài khoản của bạn.
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsAuthModalOpen(true)}
                            className="mt-5 rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#46316D]"
                        >
                            Đăng nhập
                        </button>
                    </section>
                )}

                {accountState.status === "authenticated" && (
                    <>
                        <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <p className="text-xs font-extrabold uppercase tracking-widest text-[#A47725]">
                                        HỒ SƠ TÀI KHOẢN
                                    </p>
                                    <h2 className="mt-2 break-words text-xl font-black text-[#302052] sm:text-2xl">
                                        {accountState.user.displayName}
                                    </h2>
                                    <p className="mt-2 break-all text-sm text-[#625D70]">
                                        {accountState.user.email ?? "Chưa có email"}
                                    </p>
                                </div>
                                <span
                                    className={`inline-flex w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                                        accountState.user.emailVerified
                                            ? "bg-green-100 text-green-800"
                                            : "bg-amber-100 text-amber-900"
                                    }`}
                                >
                                    {accountState.user.emailVerified
                                        ? "Email đã xác minh"
                                        : "Email chưa xác minh"}
                                </span>
                            </div>

                            <div className="mt-6 grid gap-4 border-t border-[#E5DFED] pt-5 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs font-semibold text-[#777184]">
                                        Trạng thái tài khoản
                                    </p>
                                    <p className="mt-1 text-sm font-bold text-[#302052]">
                                        {accountState.user.accountStatus === "active"
                                            ? "Đang hoạt động"
                                            : accountState.user.accountStatus}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-[#777184]">
                                        Vai trò hiện có
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {accountState.user.roles.length > 0 ? (
                                            accountState.user.roles.map((role) => (
                                                <span
                                                    key={role}
                                                    className="rounded-full bg-[#EEE8F6] px-3 py-1 text-xs font-bold text-[#302052]"
                                                >
                                                    {roleLabels[role] ?? role}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-sm text-[#625D70]">
                                                Chưa có vai trò
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </section>

                        <BuyerCenter />

                        <section className="mt-6 grid gap-4 md:grid-cols-2">
                            <article className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                                <h2 className="font-extrabold text-[#302052]">
                                    Phiên đăng nhập hiện tại
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                    Phiên này có hiệu lực đến:
                                </p>
                                <p className="mt-1 text-sm font-semibold text-[#302052]">
                                    {formatDate(accountState.session.expiresAt)}
                                </p>
                                {logoutError && (
                                    <p className="mt-3 text-sm text-red-700" role="alert">
                                        {logoutError}
                                    </p>
                                )}
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    disabled={isLoggingOut}
                                    className="mt-5 rounded-full border border-[#DED4EC] px-5 py-2.5 text-sm font-bold text-[#302052] transition hover:bg-[#F7F4FA] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isLoggingOut ? "Đang đăng xuất…" : "Đăng xuất"}
                                </button>
                            </article>

                            <article className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                                <h2 className="font-extrabold text-[#302052]">
                                    Đăng ký bán hàng
                                </h2>
                                <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                    Gửi thông tin cơ bản để tạo hồ sơ người bán. Hồ sơ sẽ ở
                                    trạng thái chờ tiếp nhận và chưa cấp quyền bán hàng.
                                </p>
                                <a
                                    href="/account/seller/register"
                                    className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#46316D]"
                                >
                                    Mở hồ sơ đăng ký
                                </a>
                            </article>

                            {accountState.user.roles.includes("seller") && (
                                <article className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                                    <h2 className="font-extrabold text-[#302052]">
                                        Hồ sơ gian hàng
                                    </h2>
                                    <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                        Cập nhật tên và mô tả công khai của gian hàng.
                                    </p>
                                    <a
                                        href="/account/seller/shop"
                                        className="mt-4 inline-flex rounded-full border border-[#DED4EC] px-5 py-2.5 text-sm font-bold text-[#302052] transition hover:bg-[#F7F4FA]"
                                    >
                                        Quản lý gian hàng
                                    </a>
                                </article>
                            )}

                            {accountState.user.roles.includes("seller") && (
                                <article className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                                    <h2 className="font-extrabold text-[#302052]">
                                        Quản lý sản phẩm
                                    </h2>
                                    <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                        Tạo và xem sản phẩm nháp thuộc gian hàng của bạn.
                                        Sản phẩm chưa được đăng bán công khai.
                                    </p>
                                    <a
                                        href="/account/seller/products"
                                        className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#46316D]"
                                    >
                                        Mở sản phẩm
                                    </a>
                                </article>
                            )}

                            {accountState.user.roles.some(
                                (role) => role === "admin" || role === "super_admin",
                            ) && (
                                <article className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm md:col-span-2">
                                    <h2 className="font-extrabold text-[#302052]">
                                        Lối vào quản trị
                                    </h2>
                                    <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                        Các thao tác quản trị được xác minh lại
                                        phía máy chủ trước khi thực hiện.
                                    </p>
                                    {accountState.user.roles.includes(
                                        "super_admin",
                                    ) && (
                                        <div className="mt-4 flex flex-wrap gap-3">
                                            <a
                                                href="/admin/pricing"
                                                className="rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white"
                                            >
                                                Cấu hình giá Pi
                                            </a>
                                            <a
                                                href="/admin/products/reviews"
                                                className="rounded-full border border-[#DED4EC] px-5 py-2.5 text-sm font-bold text-[#302052]"
                                            >
                                                Duyệt sản phẩm
                                            </a>
                                            <a
                                                href="/admin/catalog-demos"
                                                className="rounded-full border border-[#DED4EC] px-5 py-2.5 text-sm font-bold text-[#302052]"
                                            >
                                                Sản phẩm minh họa
                                            </a>
                                        </div>
                                    )}
                                    <span className="mt-4 inline-flex rounded-full bg-[#EEE8F6] px-3 py-1.5 text-xs font-bold text-[#51436D]">
                                        Chưa khả dụng
                                    </span>
                                </article>
                            )}
                        </section>
                    </>
                )}
            </div>

            {isAuthModalOpen && (
                <AuthModal
                    onClose={() => setIsAuthModalOpen(false)}
                    onAuthenticated={() => window.location.reload()}
                />
            )}
        </main>
    );
}
