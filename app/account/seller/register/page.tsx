"use client";

import { useEffect, useState, type FormEvent } from "react";

type BusinessType =
    | "individual"
    | "household_business"
    | "company"
    | "cooperative";

interface SellerApplication {
    id: string;
    applicant_name: string;
    business_type: BusinessType;
    business_name: string | null;
    application_status: string;
    submitted_at: string;
}

interface ApplicationsResponse {
    success: boolean;
    applications: SellerApplication[];
}

const businessTypeLabels: Record<BusinessType, string> = {
    individual: "Cá nhân",
    household_business: "Hộ kinh doanh",
    company: "Doanh nghiệp",
    cooperative: "Hợp tác xã",
};

const statusLabels: Record<string, string> = {
    pending: "Đang chờ tiếp nhận",
    under_review: "Đang được xem xét",
    approved: "Đã được chấp thuận",
    rejected: "Chưa được chấp thuận",
    withdrawn: "Đã rút hồ sơ",
};

function isBusinessType(value: string): value is BusinessType {
    return Object.prototype.hasOwnProperty.call(
        businessTypeLabels,
        value,
    );
}

function isApplicationsResponse(
    value: unknown,
): value is ApplicationsResponse {
    if (typeof value !== "object" || value === null) return false;

    const response = value as Partial<ApplicationsResponse>;
    return (
        response.success === true &&
        Array.isArray(response.applications) &&
        response.applications.every(
            (application) =>
                typeof application === "object" &&
                application !== null &&
                typeof application.id === "string" &&
                typeof application.applicant_name === "string" &&
                typeof application.business_type === "string" &&
                typeof application.application_status === "string" &&
                typeof application.submitted_at === "string",
        )
    );
}

function formatDate(value: string): string {
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp)
        ? new Date(timestamp).toLocaleString("vi-VN")
        : "Không xác định";
}

export default function SellerRegistrationPage() {
    const [applications, setApplications] = useState<SellerApplication[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(
        null,
    );
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [submitSuccess, setSubmitSuccess] = useState("");
    const [applicantName, setApplicantName] = useState("");
    const [phone, setPhone] = useState("");
    const [businessType, setBusinessType] =
        useState<BusinessType>("individual");
    const [businessName, setBusinessName] = useState("");

    async function loadApplications(): Promise<void> {
        setLoadError("");

        try {
            const response = await fetch("/api/seller/applications", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();

            if (response.status === 401) {
                setIsAuthenticated(false);
                setApplications([]);
                return;
            }

            if (
                !response.ok ||
                !isApplicationsResponse(data)
            ) {
                throw new Error("Không thể tải trạng thái hồ sơ.");
            }

            setIsAuthenticated(true);
            setApplications(data.applications);
        } catch {
            setLoadError(
                "Không thể tải hồ sơ. Vui lòng thử lại sau.",
            );
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        void loadApplications();
    }, []);

    const hasOpenApplication = applications.some(
        (application) =>
            application.application_status === "pending" ||
            application.application_status === "under_review",
    );

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitError("");
        setSubmitSuccess("");
        setIsSubmitting(true);

        try {
            const response = await fetch("/api/seller/applications", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    applicantName,
                    phone,
                    businessType,
                    businessName,
                }),
            });
            const data: unknown = await response.json();

            if (
                !response.ok ||
                typeof data !== "object" ||
                data === null ||
                !("success" in data) ||
                data.success !== true
            ) {
                const message =
                    typeof data === "object" &&
                    data !== null &&
                    "message" in data &&
                    typeof data.message === "string"
                        ? data.message
                        : "Không thể gửi hồ sơ.";
                throw new Error(message);
            }

            setSubmitSuccess(
                "Hồ sơ đã được gửi và đang chờ tiếp nhận. Việc gửi hồ sơ chưa đồng nghĩa với việc được chấp thuận bán hàng.",
            );
            setApplicantName("");
            setPhone("");
            setBusinessType("individual");
            setBusinessName("");
            await loadApplications();
        } catch (error) {
            setSubmitError(
                error instanceof Error
                    ? error.message
                    : "Không thể gửi hồ sơ. Vui lòng thử lại.",
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-3xl">
                <a
                    href="/account"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Trung tâm thành viên
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        PI MARKET CỘNG ĐỒNG
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Đăng ký bán hàng
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Gửi thông tin cơ bản để đề nghị mở hồ sơ người bán.
                    </p>
                </header>

                {isLoading && (
                    <section
                        className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6"
                        aria-live="polite"
                    >
                        <p className="text-sm text-[#625D70]">
                            Đang tải hồ sơ…
                        </p>
                    </section>
                )}

                {!isLoading && isAuthenticated === false && (
                    <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                        <h2 className="font-extrabold text-[#302052]">
                            Vui lòng đăng nhập
                        </h2>
                        <p className="mt-2 text-sm text-[#625D70]">
                            Đăng nhập và xác minh email để gửi hồ sơ đăng ký.
                        </p>
                        <a
                            href="/account"
                            className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white"
                        >
                            Đến trung tâm thành viên
                        </a>
                    </section>
                )}

                {loadError && (
                    <p className="mt-6 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                        {loadError}
                    </p>
                )}

                {!isLoading && isAuthenticated === true && (
                    <>
                        <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Hồ sơ của bạn
                            </h2>
                            {applications.length === 0 ? (
                                <p className="mt-3 text-sm text-[#625D70]">
                                    Bạn chưa gửi hồ sơ đăng ký người bán.
                                </p>
                            ) : (
                                <ul className="mt-4 space-y-3">
                                    {applications.map((application) => (
                                        <li
                                            key={application.id}
                                            className="rounded-xl border border-[#E5DFED] p-4"
                                        >
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                <p className="font-bold text-[#302052]">
                                                    {application.business_name ||
                                                        application.applicant_name}
                                                </p>
                                                <span className="w-fit rounded-full bg-[#EEE8F6] px-3 py-1 text-xs font-bold text-[#51436D]">
                                                    {statusLabels[
                                                        application.application_status
                                                    ] ?? "Đang xử lý"}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-xs text-[#777184]">
                                                {businessTypeLabels[
                                                    application.business_type
                                                ] ?? "Loại hình khác"}{" "}
                                                · Gửi lúc{" "}
                                                {formatDate(application.submitted_at)}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>

                        <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Thông tin đăng ký
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                Chỉ yêu cầu thông tin cơ bản. Hiện không thu thập số giấy tờ,
                                mã số thuế, tài liệu pháp lý, mô tả tự do, địa chỉ hoặc dữ liệu thanh toán.
                            </p>

                            {hasOpenApplication ? (
                                <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                                    Bạn đã có hồ sơ đang chờ xử lý. Vui lòng chờ cập nhật trước
                                    khi gửi hồ sơ mới.
                                </p>
                            ) : (
                                <form
                                    className="mt-5 space-y-4"
                                    onSubmit={handleSubmit}
                                >
                                    <label className="block">
                                        <span className="text-sm font-bold text-[#302052]">
                                            Họ và tên
                                        </span>
                                        <input
                                            required
                                            minLength={2}
                                            maxLength={100}
                                            value={applicantName}
                                            onChange={(event) =>
                                                setApplicantName(event.target.value)
                                            }
                                            className="mt-2 w-full rounded-xl border border-[#DED4EC] px-4 py-3 text-sm outline-none focus:border-[#60468E]"
                                            autoComplete="name"
                                        />
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-bold text-[#302052]">
                                            Số điện thoại
                                        </span>
                                        <input
                                            required
                                            type="tel"
                                            maxLength={25}
                                            value={phone}
                                            onChange={(event) =>
                                                setPhone(event.target.value)
                                            }
                                            className="mt-2 w-full rounded-xl border border-[#DED4EC] px-4 py-3 text-sm outline-none focus:border-[#60468E]"
                                            autoComplete="tel"
                                        />
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-bold text-[#302052]">
                                            Loại hình kinh doanh
                                        </span>
                                        <select
                                            value={businessType}
                                            onChange={(event) => {
                                                if (isBusinessType(event.target.value)) {
                                                    setBusinessType(event.target.value);
                                                }
                                            }}
                                            className="mt-2 w-full rounded-xl border border-[#DED4EC] bg-white px-4 py-3 text-sm outline-none focus:border-[#60468E]"
                                        >
                                            {Object.entries(businessTypeLabels).map(
                                                ([value, label]) => (
                                                    <option key={value} value={value}>
                                                        {label}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </label>

                                    <label className="block">
                                        <span className="text-sm font-bold text-[#302052]">
                                            Tên cơ sở kinh doanh{" "}
                                            <span className="font-normal text-[#777184]">
                                                (không bắt buộc)
                                            </span>
                                        </span>
                                        <input
                                            maxLength={150}
                                            value={businessName}
                                            onChange={(event) =>
                                                setBusinessName(event.target.value)
                                            }
                                            className="mt-2 w-full rounded-xl border border-[#DED4EC] px-4 py-3 text-sm outline-none focus:border-[#60468E]"
                                        />
                                    </label>

                                    {submitError && (
                                        <p className="text-sm text-red-700" role="alert">
                                            {submitError}
                                        </p>
                                    )}
                                    {submitSuccess && (
                                        <p className="text-sm text-green-800" role="status">
                                            {submitSuccess}
                                        </p>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#46316D] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isSubmitting
                                            ? "Đang gửi hồ sơ…"
                                            : "Gửi hồ sơ"}
                                    </button>
                                </form>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}
