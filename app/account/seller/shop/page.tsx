
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

interface SellerShop {
    id: string;
    shop_name: string;
    shop_slug: string;
    shop_description: string | null;
    shop_status: string;
    updated_at: string;
}

interface SetupApplication {
    applicant_name: string;
    phone: string;
    email: string | null;
    business_type: string;
    business_name: string | null;
}

type ShopImageType = "logo" | "banner";

function formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSellerShop(value: unknown): value is SellerShop {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.shop_name === "string" &&
        typeof value.shop_slug === "string" &&
        (typeof value.shop_description === "string" ||
            value.shop_description === null) &&
        typeof value.shop_status === "string" &&
        typeof value.updated_at === "string"
    );
}

export default function SellerShopPage() {
    const [shop, setShop] = useState<SellerShop | null>(null);
    const [setup, setSetup] = useState<SetupApplication | null>(null);

    const [shopName, setShopName] = useState("");
    const [shopDescription, setShopDescription] = useState("");
    const [province, setProvince] = useState("");
    const [district, setDistrict] = useState("");
    const [ward, setWard] = useState("");
    const [streetAddress, setStreetAddress] = useState("");

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [imageBusy, setImageBusy] = useState<ShopImageType | null>(null);

    const [logoExists, setLogoExists] = useState(true);
    const [bannerExists, setBannerExists] = useState(true);
    const [imageVersion, setImageVersion] = useState(0);

    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [imageError, setImageError] = useState("");
    const [imageSuccess, setImageSuccess] = useState("");
    const [copiedSlug, setCopiedSlug] = useState(false);

    const loadShop = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/seller/shop", {
                method: "GET",
                cache: "no-store",
            });

            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải hồ sơ gian hàng.",
                );
            }

            if (data.setupRequired === true && isRecord(data.application)) {
                const application = data.application as unknown as SetupApplication;

                setSetup(application);
                setShop(null);
                setShopName(application.business_name?.trim() || "");
                setShopDescription("");
                setLogoExists(false);
                setBannerExists(false);
                setImageSuccess("");
            } else if (isSellerShop(data.shop)) {
                setShop(data.shop);
                setSetup(null);
                setShopName(data.shop.shop_name);
                setShopDescription(data.shop.shop_description ?? "");
                setImageVersion((version) => version + 1);
                setLogoExists(true);
                setBannerExists(true);
            } else {
                throw new Error("Dữ liệu gian hàng trả về không hợp lệ.");
            }
        } catch (error) {
            setShop(null);
            setSetup(null);
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải hồ sơ gian hàng.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadShop();
    }, [loadShop]);

    async function handleCopySlug() {
        if (!shop?.shop_slug || !navigator.clipboard?.writeText) {
            setErrorMessage("Trình duyệt không hỗ trợ sao chép. Anh có thể chọn và sao chép mã gian hàng thủ công.");
            return;
        }
        try {
            await navigator.clipboard.writeText(shop.shop_slug);
            setCopiedSlug(true);
            window.setTimeout(() => setCopiedSlug(false), 2000);
        } catch {
            setErrorMessage("Không thể sao chép mã gian hàng. Anh vui lòng sao chép thủ công.");
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setIsSaving(true);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            const creating = setup !== null;

            const response = await fetch("/api/seller/shop", {
                method: creating ? "POST" : "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(
                    creating
                        ? {
                            shopName,
                            shopDescription,
                            province,
                            district,
                            ward,
                            streetAddress,
                        }
                        : {
                            shopName,
                            shopDescription,
                        },
                ),
            });

            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể lưu hồ sơ gian hàng.",
                );
            }

            setSuccessMessage(
                creating
                    ? "Đã tạo và kích hoạt gian hàng. Bạn có thể quản lý sản phẩm."
                    : "Đã cập nhật thông tin công khai của gian hàng.",
            );

            await loadShop();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể lưu hồ sơ gian hàng.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    async function handleImageUpload(
        imageType: ShopImageType,
        file: File,
    ) {
        if (!shop) return;

        const maxSize = imageType === "logo" ? 2 * 1024 * 1024 : 5 * 1024 * 1024;

        if (file.size > maxSize) {
            setImageError(
                imageType === "logo"
                    ? "Ảnh logo không được vượt quá 2 MB."
                    : "Ảnh banner không được vượt quá 5 MB.",
            );
            return;
        }

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(file.type)) {
            setImageError("Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.");
            return;
        }

        setImageBusy(imageType);
        setImageError("");
        setImageSuccess("");

        try {
            const formData = new FormData();
            formData.append("type", imageType);
            formData.append("file", file);

            const response = await fetch("/api/seller/shop/images", {
                method: "POST",
                body: formData,
            });

            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải ảnh lên.",
                );
            }

            setImageVersion((version) => version + 1);

            if (imageType === "logo") {
                setLogoExists(true);
                setImageSuccess("Đã cập nhật logo gian hàng.");
            } else {
                setBannerExists(true);
                setImageSuccess("Đã cập nhật ảnh bìa gian hàng.");
            }
        } catch (error) {
            setImageError(
                error instanceof Error
                    ? error.message
                    : "Không thể tải ảnh lên.",
            );
        } finally {
            setImageBusy(null);
        }
    }

    async function handleImageDelete(imageType: ShopImageType) {
        if (!shop) return;

        const imageName = imageType === "logo" ? "logo" : "ảnh bìa";

        if (!window.confirm(`Anh có chắc chắn muốn xóa ${imageName} gian hàng?`)) {
            return;
        }

        setImageBusy(imageType);
        setImageError("");
        setImageSuccess("");

        try {
            const response = await fetch("/api/seller/shop/images", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    type: imageType,
                }),
            });

            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể xóa ảnh.",
                );
            }

            if (imageType === "logo") {
                setLogoExists(false);
                setImageSuccess("Đã xóa logo gian hàng.");
            } else {
                setBannerExists(false);
                setImageSuccess("Đã xóa ảnh bìa gian hàng.");
            }

            setImageVersion((version) => version + 1);
        } catch (error) {
            setImageError(
                error instanceof Error ? error.message : "Không thể xóa ảnh.",
            );
        } finally {
            setImageBusy(null);
        }
    }

    const inputClass =
        "w-full rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]";

    const imageUrl = (type: ShopImageType) =>
        `/api/seller/shop/images?shopId=${encodeURIComponent(shop!.id)}&type=${type}&v=${imageVersion}`;

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-3xl">
                <a
                    href="/account/seller"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Trung tâm người bán
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        TRUNG TÂM NGƯỜI BÁN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        {setup ? "Hoàn tất thông tin gian hàng" : "Hồ sơ gian hàng"}
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        {setup
                            ? "Hồ sơ của bạn đã được Super Admin chấp thuận. Hãy bổ sung thông tin địa chỉ để kích hoạt gian hàng; không cần đăng ký hay xét duyệt lại."
                            : "Quản lý thông tin công khai, logo và ảnh bìa của gian hàng."}
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    {isLoading && (
                        <p className="text-sm text-[#625D70]" aria-live="polite">
                            Đang tải hồ sơ gian hàng…
                        </p>
                    )}

                    {!isLoading && setup && (
                        <form onSubmit={handleSubmit} className="grid gap-5">
                            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">
                                Hồ sơ đã được duyệt. Thông tin liên hệ sẽ được lấy từ hồ sơ đã nộp.
                            </div>

                            <div className="grid gap-1 text-sm">
                                <span className="font-semibold text-[#302052]">Người liên hệ</span>
                                <span>{setup.applicant_name}</span>
                                <span className="text-[#625D70]">
                                    {setup.phone}{setup.email ? ` · ${setup.email}` : ""}
                                </span>
                            </div>

                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Tên gian hàng
                                <input
                                    required
                                    minLength={2}
                                    maxLength={120}
                                    value={shopName}
                                    onChange={(e) => setShopName(e.target.value)}
                                    className={inputClass}
                                    placeholder="Nhập tên gian hàng"
                                />
                            </label>

                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Tỉnh/thành phố
                                <input
                                    required
                                    minLength={2}
                                    maxLength={120}
                                    value={province}
                                    onChange={(e) => setProvince(e.target.value)}
                                    className={inputClass}
                                    placeholder="Ví dụ: Thanh Hóa"
                                />
                            </label>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Quận/huyện (không bắt buộc)
                                    <input
                                        maxLength={120}
                                        value={district}
                                        onChange={(e) => setDistrict(e.target.value)}
                                        className={inputClass}
                                    />
                                </label>

                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Phường/xã (không bắt buộc)
                                    <input
                                        maxLength={120}
                                        value={ward}
                                        onChange={(e) => setWard(e.target.value)}
                                        className={inputClass}
                                    />
                                </label>
                            </div>

                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Địa chỉ cụ thể
                                <input
                                    required
                                    minLength={5}
                                    maxLength={250}
                                    value={streetAddress}
                                    onChange={(e) => setStreetAddress(e.target.value)}
                                    className={inputClass}
                                    placeholder="Số nhà, đường/thôn, tổ dân phố…"
                                />
                            </label>

                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Mô tả gian hàng (không bắt buộc)
                                <textarea
                                    maxLength={1500}
                                    rows={4}
                                    value={shopDescription}
                                    onChange={(e) => setShopDescription(e.target.value)}
                                    className={inputClass}
                                />
                            </label>

                            <p className="text-xs leading-5 text-[#777184]">
                                Khi hoàn tất, hệ thống tạo gian hàng và địa chỉ kinh doanh mặc định.
                                Tên, số điện thoại và email liên hệ lấy từ hồ sơ đã được duyệt.
                            </p>

                            {errorMessage && (
                                <p className="text-sm text-red-700" role="alert">{errorMessage}</p>
                            )}
                            {successMessage && (
                                <p className="text-sm text-green-700" role="status">{successMessage}</p>
                            )}

                            <button
                                type="submit"
                                disabled={isSaving}
                                className="w-fit rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                            >
                                {isSaving ? "Đang tạo gian hàng…" : "Hoàn tất và kích hoạt gian hàng"}
                            </button>
                        </form>
                    )}

                    {!isLoading && shop && (
                        <div className="grid gap-8">
                            <div className="rounded-2xl border border-[#E5DFED] bg-[#FAF8FC] p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-[#777184]">
                                            Tổng quan gian hàng
                                        </p>
                                        <h2 className="mt-1 text-xl font-black text-[#302052]">
                                            {shop.shop_name}
                                        </h2>
                                    </div>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${shop.shop_status === "active" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                                        {shop.shop_status === "active" ? "Đang hoạt động" : shop.shop_status}
                                    </span>
                                </div>
                                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                                    <div className="rounded-xl bg-white p-3">
                                        <p className="text-xs text-[#777184]">Mã đường dẫn gian hàng</p>
                                        <p className="mt-1 break-all font-semibold text-[#302052]">{shop.shop_slug}</p>
                                        <button type="button" onClick={() => void handleCopySlug()} className="mt-2 text-xs font-bold text-[#60468E] underline">
                                            {copiedSlug ? "Đã sao chép" : "Sao chép mã gian hàng"}
                                        </button>
                                    </div>
                                    <div className="rounded-xl bg-white p-3">
                                        <p className="text-xs text-[#777184]">Cập nhật gần nhất</p>
                                        <p className="mt-1 font-semibold text-[#302052]">{formatDate(shop.updated_at)}</p>
                                    </div>
                                </div>
                                <p className="mt-3 text-xs leading-5 text-[#777184]">
                                    Mã gian hàng được hệ thống tạo tự động. Việc chỉnh sửa tên và mô tả bên dưới không làm thay đổi quyền sở hữu hoặc quyền phê duyệt sản phẩm.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="grid gap-5">

                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Tên gian hàng
                                    <input
                                        required
                                        minLength={2}
                                        maxLength={120}
                                        value={shopName}
                                        onChange={(e) => setShopName(e.target.value)}
                                        className={inputClass}
                                    />
                                    <span className="text-right text-xs font-normal text-[#777184]">{shopName.length}/120 ký tự</span>
                                </label>

                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Mô tả công khai
                                    <textarea
                                        maxLength={1500}
                                        rows={5}
                                        value={shopDescription}
                                        onChange={(e) => setShopDescription(e.target.value)}
                                        className={inputClass}
                                    />
                                </label>

                                <p className="text-xs text-[#777184]">
                                    Đường dẫn gian hàng:{" "}
                                    <span className="font-semibold">{shop.shop_slug}</span>
                                </p>

                                {errorMessage && (
                                    <p className="text-sm text-red-700" role="alert">{errorMessage}</p>
                                )}
                                {successMessage && (
                                    <p className="text-sm text-green-700" role="status">{successMessage}</p>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="w-fit rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                                >
                                    {isSaving ? "Đang lưu…" : "Lưu hồ sơ"}
                                </button>
                            </form>

                            <div className="border-t border-[#E5DFED] pt-7">
                                <h2 className="text-lg font-black text-[#302052]">
                                    Hình ảnh gian hàng
                                </h2>
                                <p className="mt-1 text-sm leading-6 text-[#777184]">
                                    Logo và ảnh bìa giúp khách hàng nhận diện gian hàng của anh.
                                    Chấp nhận JPG, PNG và WebP. Tải ảnh mới lên sẽ thay thế ảnh cùng loại đang sử dụng.
                                </p>

                                {imageError && (
                                    <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
                                        {imageError}
                                    </p>
                                )}
                                {imageSuccess && (
                                    <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800" role="status">
                                        {imageSuccess}
                                    </p>
                                )}

                                <div className="mt-6 grid gap-7">
                                    <div className="grid gap-3">
                                        <div>
                                            <h3 className="font-bold text-[#302052]">Logo gian hàng</h3>
                                            <p className="mt-1 text-xs text-[#777184]">
                                                Dung lượng tối đa 2 MB.
                                            </p>
                                        </div>

                                        <div className="flex min-h-36 items-center justify-center rounded-2xl border border-dashed border-[#CFC3DF] bg-[#FAF8FC] p-4">
                                            {logoExists ? (
                                                <img
                                                    key={`logo-${imageVersion}`}
                                                    src={imageUrl("logo")}
                                                    alt="Logo gian hàng"
                                                    className="max-h-32 max-w-full rounded-xl object-contain"
                                                    onError={() => setLogoExists(false)}
                                                />
                                            ) : (
                                                <div className="text-center text-sm text-[#938BA0]">
                                                    <p className="text-3xl">🏪</p>
                                                    <p>Chưa có logo gian hàng</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3">
                                            <label className="cursor-pointer rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#60468E]">
                                                {imageBusy === "logo" ? "Đang tải lên…" : "Chọn logo"}
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    disabled={imageBusy !== null}
                                                    className="hidden"
                                                    onChange={(event) => {
                                                        const file = event.target.files?.[0];
                                                        event.target.value = "";
                                                        if (file) void handleImageUpload("logo", file);
                                                    }}
                                                />
                                            </label>

                                            {logoExists && (
                                                <button
                                                    type="button"
                                                    disabled={imageBusy !== null}
                                                    onClick={() => void handleImageDelete("logo")}
                                                    className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Xóa logo
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid gap-3">
                                        <div>
                                            <h3 className="font-bold text-[#302052]">Ảnh bìa gian hàng</h3>
                                            <p className="mt-1 text-xs text-[#777184]">
                                                Dung lượng tối đa 5 MB. Nên sử dụng ảnh nằm ngang.
                                            </p>
                                        </div>

                                        <div className="flex min-h-40 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#CFC3DF] bg-[#FAF8FC] p-3">
                                            {bannerExists ? (
                                                <img
                                                    key={`banner-${imageVersion}`}
                                                    src={imageUrl("banner")}
                                                    alt="Ảnh bìa gian hàng"
                                                    className="max-h-52 w-full rounded-xl object-cover"
                                                    onError={() => setBannerExists(false)}
                                                />
                                            ) : (
                                                <div className="text-center text-sm text-[#938BA0]">
                                                    <p className="text-3xl">🖼️</p>
                                                    <p>Chưa có ảnh bìa gian hàng</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3">
                                            <label className="cursor-pointer rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#60468E]">
                                                {imageBusy === "banner" ? "Đang tải lên…" : "Chọn ảnh bìa"}
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    disabled={imageBusy !== null}
                                                    className="hidden"
                                                    onChange={(event) => {
                                                        const file = event.target.files?.[0];
                                                        event.target.value = "";
                                                        if (file) void handleImageUpload("banner", file);
                                                    }}
                                                />
                                            </label>

                                            {bannerExists && (
                                                <button
                                                    type="button"
                                                    disabled={imageBusy !== null}
                                                    onClick={() => void handleImageDelete("banner")}
                                                    className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    Xóa ảnh bìa
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {!isLoading && !shop && !setup && (
                        <div role="alert">
                            <p className="text-sm text-red-700">
                                {errorMessage || "Tài khoản chưa có hồ sơ người bán đã được duyệt."}
                            </p>
                            <button
                                type="button"
                                onClick={() => void loadShop()}
                                className="mt-3 text-sm font-bold text-[#302052] underline"
                            >
                                Thử lại
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
