
"use client";

import { useEffect, useState } from "react";

type AccessState = "checking" | "allowed" | "denied" | "error";

interface AdminModule {
    title: string;
    description: string;
    href?: string;
    state: "ready" | "limited" | "planned";
    stateLabel: string;
    group: string;
}

const modules: AdminModule[] = [
    {
        title: "Giá và quy tắc Pi",
        description: "Cấu hình chế độ giá, tỷ giá tham chiếu và quy tắc hiển thị giá.",
        href: "/admin/pricing",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "Vận hành thương mại",
    },
    {
        title: "Kiểm duyệt sản phẩm",
        description: "Xem hàng chờ và ghi nhận quyết định duyệt hoặc từ chối sản phẩm.",
        href: "/admin/products/reviews",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "Vận hành thương mại",
    },
    {
        title: "Sản phẩm minh họa",
        description: "Quản lý dữ liệu sản phẩm mẫu phục vụ trình diễn.",
        href: "/admin/catalog-demos",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "Vận hành thương mại",
    },
    {
        title: "Nội dung cộng đồng",
        description: "Quản lý bản nháp, phiên bản, xuất bản và lưu trữ nội dung CMS.",
        href: "/admin/content",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "Nội dung và cộng đồng",
    },
    {
        title: "Chiến dịch đăng ký",
        description: "Theo dõi đăng ký và cấu hình thời gian tiếp nhận chiến dịch.",
        href: "/admin/registration",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "Nội dung và cộng đồng",
    },
    {
        title: "Trung tâm hỗ trợ",
        description: "Theo dõi chính sách hỗ trợ, trạng thái tiếp nhận và các hồ sơ hỗ trợ.",
        href: "/admin/support",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "An toàn và hỗ trợ",
    },
    {
        title: "Hồ sơ hỗ trợ",
        description: "Xử lý các trường hợp hỗ trợ theo quy trình hiện có.",
        href: "/admin/support/cases",
        state: "ready",
        stateLabel: "Đã có trang quản trị",
        group: "An toàn và hỗ trợ",
    },
    {
        title: "Trợ lý AI quản trị",
        description: "Theo dõi trạng thái AI. AI đang tắt và không gửi dữ liệu tới nhà cung cấp.",
        href: "/admin/ai",
        state: "limited",
        stateLabel: "Đang tắt",
        group: "An toàn và hỗ trợ",
    },
    {
        title: "Thành viên và tài khoản",
        description: "Chưa có bộ API quản trị thành viên hoàn chỉnh được xác nhận trong mã nguồn hiện tại.",
        state: "planned",
        stateLabel: "Chưa triển khai đầy đủ",
        group: "Quản trị nền tảng",
    },
    {
        title: "Người bán và gian hàng",
        description: "Xem hồ sơ đăng ký người bán đang chờ và ghi nhận quyết định phê duyệt hoặc từ chối.",
        href: "/admin/seller-applications",
        state: "ready",
        stateLabel: "Đã có trang xét duyệt hồ sơ",
        group: "Quản trị nền tảng",
    },
    {
        title: "Đơn hàng và thanh toán",
        description: "Các quyền liên quan hiện đang khóa; chưa xác nhận đủ API quản trị và quy trình đối soát.",
        state: "planned",
        stateLabel: "Đang khóa an toàn",
        group: "Quản trị nền tảng",
    },
    {
        title: "Phân quyền quản trị",
        description: "Có nền tảng governance và yêu cầu cấp quyền; nhiều quyền vẫn khóa chờ API và phê duyệt.",
        state: "limited",
        stateLabel: "Nền tảng một phần",
        group: "Bảo mật và phân quyền",
    },
    {
        title: "Nhật ký kiểm toán",
        description: "Danh mục quyền có khai báo nhật ký đặc quyền; cần hoàn thiện API đọc và giao diện kiểm toán.",
        state: "planned",
        stateLabel: "Chưa triển khai đầy đủ",
        group: "Bảo mật và phân quyền",
    },
];

const groups = [
    "Quản trị nền tảng",
    "Vận hành thương mại",
    "Nội dung và cộng đồng",
    "An toàn và hỗ trợ",
    "Bảo mật và phân quyền",
];

function stateClasses(state: AdminModule["state"]): string {
    if (state === "ready") return "bg-emerald-50 text-emerald-800";
    if (state === "limited") return "bg-amber-50 text-amber-800";
    return "bg-slate-100 text-slate-600";
}

export default function SuperAdminDashboardPage() {
    const [access, setAccess] = useState<AccessState>("checking");
    const [message, setMessage] = useState("");

    useEffect(() => {
        let active = true;

        async function verifyAccess() {
            try {
                const response = await fetch("/api/admin/access", {
                    method: "GET",
                    cache: "no-store",
                    credentials: "same-origin",
                });
                const result: unknown = await response.json();
                if (!active) return;

                if (response.ok && typeof result === "object" && result !== null &&
                    "success" in result && result.success === true) {
                    setAccess("allowed");
                    return;
                }

                const detail =
                    typeof result === "object" && result !== null &&
                        "message" in result && typeof result.message === "string"
                        ? result.message
                        : "Tài khoản không được phép truy cập Trung tâm Super Admin.";
                setMessage(detail);
                setAccess(response.status === 401 || response.status === 403 ? "denied" : "error");
            } catch {
                if (active) {
                    setMessage("Không thể xác minh quyền quản trị. Vui lòng thử lại sau.");
                    setAccess("error");
                }
            }
        }

        void verifyAccess();
        return () => { active = false; };
    }, []);

    if (access !== "allowed") {
        return (
            <main className="min-h-screen bg-[#F7F4FA] px-4 py-10 text-[#292238]">
                <section className="mx-auto max-w-xl rounded-3xl border border-[#E5DFED] bg-white p-8 shadow-sm">
                    <a href="/account" className="text-sm font-bold text-[#302052]">← Trung tâm thành viên</a>
                    <div className="mt-8 text-3xl" aria-hidden="true">♜</div>
                    <h1 className="mt-3 text-2xl font-black text-[#302052]">Trung tâm điều hành Super Admin</h1>
                    {access === "checking" ? (
                        <p className="mt-3 text-sm text-[#625D70]" role="status">Đang xác minh phiên đăng nhập và quyền Super Admin…</p>
                    ) : (
                        <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900" role="alert">
                            {message}
                        </div>
                    )}
                    <a href="/account" className="mt-6 inline-flex rounded-full bg-[#302052] px-5 py-3 text-sm font-bold text-white">Quay lại tài khoản</a>
                </section>
            </main>
        );
    }

    const readyCount = modules.filter((item) => item.state === "ready").length;
    const limitedCount = modules.filter((item) => item.state === "limited").length;
    const plannedCount = modules.filter((item) => item.state === "planned").length;

    return (
        <main className="min-h-screen bg-[#F7F4FA] text-[#292238]">
            <div className="flex min-h-screen">
                <aside className="hidden w-64 shrink-0 flex-col bg-[#24163D] px-5 py-7 text-white lg:flex">
                    <a href="/" className="text-xs font-black tracking-[0.2em] text-[#F3E5C5]">PI MARKET CỘNG ĐỒNG</a>
                    <h2 className="mt-3 text-xl font-black">SUPER ADMIN</h2>
                    <p className="mt-1 text-xs text-white/60">Trung tâm điều hành nền tảng</p>
                    <nav className="mt-9 space-y-1" aria-label="Điều hướng quản trị">
                        <a href="/admin" className="block rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-[#F3E5C5]">Tổng quan</a>
                        {groups.map((group) => (
                            <a key={group} href={`#${groups.indexOf(group)}`} className="block rounded-xl px-4 py-3 text-sm text-white/75 transition hover:bg-white/10 hover:text-white">{group}</a>
                        ))}
                    </nav>
                    <div className="mt-auto border-t border-white/15 pt-5">
                        <a href="/account" className="text-sm font-semibold text-white/75 hover:text-white">← Trung tâm thành viên</a>
                    </div>
                </aside>

                <div className="min-w-0 flex-1">
                    <header className="bg-gradient-to-r from-[#24163D] via-[#302052] to-[#60468E] px-5 py-8 text-white sm:px-8 lg:px-10">
                        <div className="mx-auto max-w-7xl">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-extrabold tracking-[0.22em] text-[#F3E5C5]">PI MARKET CỘNG ĐỒNG · CONTROL CENTER</p>
                                    <h1 className="mt-2 text-2xl font-black sm:text-3xl">Trung tâm điều hành cấp cao</h1>
                                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">Một điểm truy cập thống nhất để giám sát các phân hệ quản trị. Mọi thao tác vẫn được API xác minh quyền độc lập ở phía máy chủ.</p>
                                </div>
                                <span className="rounded-full border border-[#D9AD55]/60 bg-[#D9AD55]/15 px-4 py-2 text-xs font-bold text-[#F3E5C5]">SUPER ADMIN · ĐÃ XÁC MINH</span>
                            </div>
                        </div>
                    </header>

                    <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 lg:px-10">
                        <section className="grid gap-4 sm:grid-cols-3" aria-label="Tình trạng phân hệ">
                            <div className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <p className="text-xs font-bold text-[#777184]">Đã có trang quản trị</p>
                                <p className="mt-2 text-3xl font-black text-[#16865B]">{readyCount}</p>
                                <p className="mt-1 text-xs text-[#625D70]">Có giao diện quản trị hiện hữu</p>
                            </div>
                            <div className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <p className="text-xs font-bold text-[#777184]">Một phần / đang giới hạn</p>
                                <p className="mt-2 text-3xl font-black text-[#A47725]">{limitedCount}</p>
                                <p className="mt-1 text-xs text-[#625D70]">Chưa mở toàn bộ chức năng</p>
                            </div>
                            <div className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <p className="text-xs font-bold text-[#777184]">Cần hoàn thiện</p>
                                <p className="mt-2 text-3xl font-black text-[#625D70]">{plannedCount}</p>
                                <p className="mt-1 text-xs text-[#625D70]">Không hiển thị số liệu vận hành giả</p>
                            </div>
                        </section>

                        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-black text-[#302052]">Các phân hệ quản trị</h2>
                                <p className="mt-1 text-sm text-[#625D70]">Trạng thái được phân loại theo mã nguồn hiện có, không phải số liệu production.</p>
                            </div>
                            <a href="/account" className="text-sm font-bold text-[#302052] hover:text-[#8C641F]">Tài khoản của tôi →</a>
                        </div>

                        <div className="mt-5 space-y-8">
                            {groups.map((group, index) => (
                                <section key={group} id={String(index)} className="scroll-mt-6">
                                    <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[#8C641F]">{group}</h3>
                                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                        {modules.filter((item) => item.group === group).map((item) => (
                                            <article key={item.title} className="flex flex-col rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                                <div className="flex items-start justify-between gap-3">
                                                    <h4 className="font-extrabold text-[#302052]">{item.title}</h4>
                                                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${stateClasses(item.state)}`}>{item.stateLabel}</span>
                                                </div>
                                                <p className="mt-3 flex-1 text-sm leading-6 text-[#625D70]">{item.description}</p>
                                                {item.href ? (
                                                    <a href={item.href} className="mt-5 inline-flex w-fit items-center rounded-full bg-[#302052] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#46316D]">Mở phân hệ <span className="ml-2" aria-hidden="true">→</span></a>
                                                ) : (
                                                    <span className="mt-5 inline-flex w-fit rounded-full border border-[#E5DFED] px-4 py-2.5 text-xs font-semibold text-[#777184]">Chưa mở thao tác</span>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>

                        <section className="mt-9 rounded-2xl border border-[#E7D9B9] bg-[#FFF9EC] p-5">
                            <h2 className="font-extrabold text-[#604719]">Nguyên tắc an toàn quản trị</h2>
                            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#725B32]">
                                <li>AI quản trị tiếp tục tắt; không tự duyệt, xuất bản, khóa tài khoản hoặc thay đổi phân quyền.</li>
                                <li>Quyền đang khóa trong Permission Registry không được tự động mở từ giao diện.</li>
                                <li>Thao tác nhạy cảm phải tiếp tục xác thực lại và ghi nhận theo API nghiệp vụ tương ứng.</li>
                                <li>Trang tổng quan không tự tạo số liệu; các chỉ số vận hành chỉ bổ sung sau khi có API và nguồn dữ liệu được xác minh.</li>
                            </ul>
                        </section>
                    </div>
                </div>
            </div>
        </main>
    );
}