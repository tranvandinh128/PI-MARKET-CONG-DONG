
"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from "react";

type PricingMode = "FIXED" | "OKX_REFERENCE";
type DisplayMode = "PI" | "VND" | "BOTH";
type RoundingMode = "ceil" | "floor" | "half_up";

interface PricingSettings {
    pricingMode: PricingMode;
    displayMode: DisplayMode;
    enabled: boolean;
    fixedVndPerPi: string | null;
    usdtVndRate: string | null;
    roundingMode: RoundingMode | null;
    piDecimals: number | null;
    marketMaxAgeSeconds: number | null;
    version: number;
    updatedAt: string;
    latestMarketRate: {
        piUsdtRate: string;
        observedAt: string;
    } | null;
}

interface PricingForm {
    pricingMode: PricingMode;
    displayMode: DisplayMode;
    enabled: boolean;
    fixedVndPerPi: string;
    usdtVndRate: string;
    roundingMode: "" | RoundingMode;
    piDecimals: string;
    marketMaxAgeSeconds: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isPricingSettings(value: unknown): value is PricingSettings {
    if (!isRecord(value)) return false;

    return (
        (value.pricingMode === "FIXED" ||
            value.pricingMode === "OKX_REFERENCE") &&
        (value.displayMode === "PI" ||
            value.displayMode === "VND" ||
            value.displayMode === "BOTH") &&
        typeof value.enabled === "boolean" &&
        (typeof value.fixedVndPerPi === "string" ||
            value.fixedVndPerPi === null) &&
        (typeof value.usdtVndRate === "string" ||
            value.usdtVndRate === null) &&
        (value.roundingMode === "ceil" ||
            value.roundingMode === "floor" ||
            value.roundingMode === "half_up" ||
            value.roundingMode === null) &&
        (typeof value.piDecimals === "number" ||
            value.piDecimals === null) &&
        (typeof value.marketMaxAgeSeconds === "number" ||
            value.marketMaxAgeSeconds === null) &&
        typeof value.version === "number" &&
        typeof value.updatedAt === "string" &&
        (value.latestMarketRate === null ||
            (isRecord(value.latestMarketRate) &&
                typeof value.latestMarketRate.piUsdtRate === "string" &&
                typeof value.latestMarketRate.observedAt === "string"))
    );
}

function toForm(settings: PricingSettings): PricingForm {
    return {
        pricingMode: settings.pricingMode,
        displayMode: settings.displayMode,
        enabled: settings.enabled,
        fixedVndPerPi: settings.fixedVndPerPi ?? "",
        usdtVndRate: settings.usdtVndRate ?? "",
        roundingMode: settings.roundingMode ?? "",
        piDecimals:
            settings.piDecimals === null
                ? ""
                : String(settings.piDecimals),
        marketMaxAgeSeconds:
            settings.marketMaxAgeSeconds === null
                ? ""
                : String(settings.marketMaxAgeSeconds),
    };
}

export default function AdminPricingPage() {
    const [settings, setSettings] = useState<PricingSettings | null>(null);
    const [form, setForm] = useState<PricingForm | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isBusy, setIsBusy] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");
    const operationLockRef = useRef(false);

    const loadSettings = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/admin/pricing", {
                method: "GET",
                cache: "no-store",
            });

            const data: unknown = await response.json();

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isPricingSettings(data.settings)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải cấu hình giá.",
                );
            }

            setSettings(data.settings);
            setForm(toForm(data.settings));
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải cấu hình giá.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadSettings();
    }, [loadSettings]);

    function updateForm<K extends keyof PricingForm>(
        key: K,
        value: PricingForm[K],
    ) {
        setForm((current) =>
            current ? { ...current, [key]: value } : current,
        );
    }

    async function submitConfiguration(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!form || !settings || isBusy || operationLockRef.current) {
            return;
        }

        const confirmed = window.confirm(
            "Anh có chắc chắn muốn lưu cấu hình giá Pi mới cho toàn hệ thống không?",
        );

        if (!confirmed) return;

        operationLockRef.current = true;
        setIsBusy(true);
        setErrorMessage("");
        setNotice("");

        try {
            // Đọc phiên bản mới nhất từ máy chủ để tránh gửi version cũ.
            const latestResponse = await fetch("/api/admin/pricing", {
                method: "GET",
                cache: "no-store",
            });

            const latestData: unknown = await latestResponse.json();

            if (
                !latestResponse.ok ||
                !isRecord(latestData) ||
                latestData.success !== true ||
                !isPricingSettings(latestData.settings)
            ) {
                throw new Error(
                    isRecord(latestData) && typeof latestData.message === "string"
                        ? latestData.message
                        : "Không thể tải phiên bản cấu hình mới nhất.",
                );
            }

            const latestSettings = latestData.settings;
            setSettings(latestSettings);

            const expectedFixedVndPerPi =
                form.pricingMode === "FIXED" && form.fixedVndPerPi.trim()
                    ? form.fixedVndPerPi.trim()
                    : null;

            const expectedUsdtVndRate =
                form.pricingMode === "OKX_REFERENCE" && form.usdtVndRate.trim()
                    ? form.usdtVndRate.trim()
                    : null;

            const expectedRoundingMode = form.roundingMode || null;
            const expectedPiDecimals =
                form.piDecimals === "" ? null : Number(form.piDecimals);
            const expectedMarketMaxAgeSeconds =
                form.pricingMode === "OKX_REFERENCE" && form.marketMaxAgeSeconds !== ""
                    ? Number(form.marketMaxAgeSeconds)
                    : null;

            const response = await fetch("/api/admin/pricing", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                cache: "no-store",
                body: JSON.stringify({
                    pricingMode: form.pricingMode,
                    displayMode: form.displayMode,
                    enabled: form.enabled,
                    fixedVndPerPi: expectedFixedVndPerPi,
                    usdtVndRate: expectedUsdtVndRate,
                    roundingMode: expectedRoundingMode,
                    piDecimals: expectedPiDecimals,
                    marketMaxAgeSeconds: expectedMarketMaxAgeSeconds,
                    version: latestSettings.version,
                }),
            });

            const data: unknown = await response.json();

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isPricingSettings(data.settings)
            ) {
                if (
                    isRecord(data) &&
                    data.code === "VERSION_CONFLICT"
                ) {
                    const refreshResponse = await fetch("/api/admin/pricing", {
                        method: "GET",
                        cache: "no-store",
                    });
                    const refreshData: unknown = await refreshResponse.json();

                    if (
                        refreshResponse.ok &&
                        isRecord(refreshData) &&
                        refreshData.success === true &&
                        isPricingSettings(refreshData.settings)
                    ) {
                        setSettings(refreshData.settings);
                    }

                    throw new Error(
                        "Cấu hình vừa được cập nhật ở phiên khác. Phiên bản mới đã được tải; anh vui lòng kiểm tra rồi bấm Lưu lại.",
                    );
                }

                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể xác nhận cấu hình đã được lưu.",
                );
            }

            const savedSettings = data.settings;

            // Đối chiếu toàn bộ giá trị đã chuẩn hóa mà máy chủ xác nhận.
            const verified =
                savedSettings.version >= latestSettings.version &&
                savedSettings.enabled === form.enabled &&
                savedSettings.pricingMode === form.pricingMode &&
                savedSettings.displayMode === form.displayMode &&
                savedSettings.fixedVndPerPi === expectedFixedVndPerPi &&
                savedSettings.usdtVndRate === expectedUsdtVndRate &&
                savedSettings.roundingMode === expectedRoundingMode &&
                savedSettings.piDecimals === expectedPiDecimals &&
                savedSettings.marketMaxAgeSeconds === expectedMarketMaxAgeSeconds;

            if (!verified) {
                throw new Error(
                    "Dữ liệu máy chủ trả về chưa khớp cấu hình vừa gửi. Chưa xác nhận lưu thành công.",
                );
            }

            // Đồng bộ cả cấu hình lẫn version theo dữ liệu máy chủ trả về.
            setSettings(savedSettings);
            setForm(toForm(savedSettings));

            setNotice(
                savedSettings.enabled
                    ? "Đã lưu và xác nhận cấu hình giá Pi trên toàn hệ thống."
                    : "Đã lưu và xác nhận tắt giá Pi trên toàn hệ thống.",
            );
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể lưu cấu hình giá.",
            );
        } finally {
            operationLockRef.current = false;
            setIsBusy(false);
        }
    }

    async function refreshOkxRate() {
        if (isBusy || operationLockRef.current) return;

        const confirmed = window.confirm(
            "Anh có chắc chắn muốn lấy tỷ giá PI-USDT mới nhất từ OKX và lưu vào hệ thống không?",
        );

        if (!confirmed) return;

        operationLockRef.current = true;
        setIsBusy(true);
        setErrorMessage("");
        setNotice("");

        try {
            const response = await fetch("/api/admin/pricing", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                cache: "no-store",
                body: JSON.stringify({}),
            });

            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể làm mới tỷ giá OKX.",
                );
            }

            setNotice("Đã lưu snapshot PI-USDT mới từ OKX.");
            await loadSettings();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể làm mới tỷ giá OKX.",
            );
        } finally {
            operationLockRef.current = false;
            setIsBusy(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-4xl">
                <a
                    href="/account"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Trung tâm thành viên
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        SUPER ADMIN
                    </p>

                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Giá Pi toàn hệ thống
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Chọn nguồn định giá và cách hiển thị đồng nhất trên
                        toàn dự án. Cấu hình chưa tạo đơn hoặc xử lý thanh toán.
                    </p>
                </header>

                {isLoading && (
                    <p className="mt-6 text-sm text-[#625D70]" aria-live="polite">
                        Đang tải cấu hình…
                    </p>
                )}

                {form && settings && (
                    <form
                        onSubmit={submitConfiguration}
                        className="mt-6 grid gap-6"
                    >
                        <section className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Nguồn giá Pi
                            </h2>

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <label className="flex cursor-pointer gap-3 rounded-xl border border-[#DED4EC] p-4">
                                    <input
                                        type="radio"
                                        name="pricingMode"
                                        checked={form.pricingMode === "FIXED"}
                                        onChange={() =>
                                            updateForm("pricingMode", "FIXED")
                                        }
                                    />

                                    <span>
                                        <span className="block font-bold text-[#302052]">
                                            Tỷ giá cố định
                                        </span>
                                        <span className="mt-1 block text-xs text-[#625D70]">
                                            Do Super Admin nhập VNĐ cho mỗi Pi.
                                        </span>
                                    </span>
                                </label>

                                <label className="flex cursor-pointer gap-3 rounded-xl border border-[#DED4EC] p-4">
                                    <input
                                        type="radio"
                                        name="pricingMode"
                                        checked={
                                            form.pricingMode === "OKX_REFERENCE"
                                        }
                                        onChange={() =>
                                            updateForm(
                                                "pricingMode",
                                                "OKX_REFERENCE",
                                            )
                                        }
                                    />

                                    <span>
                                        <span className="block font-bold text-[#302052]">
                                            Tham chiếu OKX
                                        </span>
                                        <span className="mt-1 block text-xs text-[#625D70]">
                                            Giá Pi/USDT từ PI-USDT; quy đổi
                                            USDT/VNĐ do Super Admin cấu hình.
                                        </span>
                                    </span>
                                </label>
                            </div>

                            {form.pricingMode === "FIXED" ? (
                                <label className="mt-4 grid max-w-md gap-2 text-sm font-semibold text-[#302052]">
                                    Tỷ giá cố định (VNĐ / Pi)
                                    <input
                                        inputMode="decimal"
                                        value={form.fixedVndPerPi}
                                        onChange={(event) =>
                                            updateForm(
                                                "fixedVndPerPi",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Nhập tỷ giá đã được quyết định"
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    />
                                </label>
                            ) : (
                                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                    <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                        Tỷ giá quy đổi USDT / VNĐ
                                        <input
                                            inputMode="decimal"
                                            value={form.usdtVndRate}
                                            onChange={(event) =>
                                                updateForm(
                                                    "usdtVndRate",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Nhập tỷ giá quy đổi"
                                            className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                        />
                                    </label>

                                    <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                        Tuổi dữ liệu tối đa (giây)
                                        <input
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={form.marketMaxAgeSeconds}
                                            onChange={(event) =>
                                                updateForm(
                                                    "marketMaxAgeSeconds",
                                                    event.target.value,
                                                )
                                            }
                                            className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                        />
                                    </label>

                                    <div className="sm:col-span-2 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                                        Giá VNĐ/Pi được tính từ snapshot OKX
                                        PI-USDT nhân với tỷ giá USDT/VNĐ do
                                        Super Admin nhập. Đây không phải giá
                                        USDT/VNĐ do OKX cung cấp.
                                    </div>
                                </div>
                            )}
                        </section>

                        <section className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Hiển thị và độ chính xác
                            </h2>

                            <div className="mt-4 grid gap-4 sm:grid-cols-3">
                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Giá hiển thị toàn dự án
                                    <select
                                        value={form.displayMode}
                                        onChange={(event) => {
                                            const value = event.target.value;

                                            if (
                                                value === "PI" ||
                                                value === "VND" ||
                                                value === "BOTH"
                                            ) {
                                                updateForm("displayMode", value);
                                            }
                                        }}
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    >
                                        <option value="PI">Chỉ Pi</option>
                                        <option value="VND">Chỉ VNĐ</option>
                                        <option value="BOTH">Pi và VNĐ</option>
                                    </select>
                                </label>

                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Quy tắc làm tròn Pi
                                    <select
                                        value={form.roundingMode}
                                        onChange={(event) => {
                                            const value = event.target.value;

                                            if (
                                                value === "" ||
                                                value === "ceil" ||
                                                value === "floor" ||
                                                value === "half_up"
                                            ) {
                                                updateForm("roundingMode", value);
                                            }
                                        }}
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    >
                                        <option value="">Chưa chọn</option>
                                        <option value="ceil">
                                            Làm tròn lên
                                        </option>
                                        <option value="floor">
                                            Làm tròn xuống
                                        </option>
                                        <option value="half_up">
                                            Làm tròn gần nhất
                                        </option>
                                    </select>
                                </label>

                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Số chữ số Pi
                                    <input
                                        type="number"
                                        min="0"
                                        max="12"
                                        step="1"
                                        value={form.piDecimals}
                                        onChange={(event) =>
                                            updateForm(
                                                "piDecimals",
                                                event.target.value,
                                            )
                                        }
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    />
                                </label>
                            </div>

                            <label className="mt-5 flex items-start gap-3 text-sm text-[#302052]">
                                <input
                                    type="checkbox"
                                    checked={form.enabled}
                                    onChange={(event) =>
                                        updateForm("enabled", event.target.checked)
                                    }
                                    className="mt-1"
                                />

                                <span>
                                    Kích hoạt giá Pi theo cấu hình này cho toàn
                                    dự án.
                                </span>
                            </label>

                            <p className="mt-2 text-xs leading-5 text-[#625D70]">
                                Khi tắt hoặc dữ liệu OKX quá cũ, hệ thống không
                                tự dùng tỷ giá thay thế. Sản phẩm demo không
                                được gán giá Pi.
                            </p>
                        </section>

                        {form.pricingMode === "OKX_REFERENCE" && (
                            <section className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-extrabold text-[#302052]">
                                    Tỷ giá thị trường
                                </h2>

                                <p className="mt-2 text-sm text-[#625D70]">
                                    Snapshot PI-USDT gần nhất:{" "}
                                    {settings.latestMarketRate
                                        ? `${settings.latestMarketRate.piUsdtRate} USDT · ${settings.latestMarketRate.observedAt}`
                                        : "Chưa có"}
                                </p>

                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void refreshOkxRate()}
                                    className="mt-4 rounded-full border border-[#DED4EC] px-5 py-2.5 text-sm font-bold text-[#302052] disabled:opacity-50"
                                >
                                    {isBusy
                                        ? "Đang xử lý…"
                                        : "Làm mới từ OKX"}
                                </button>

                                <p className="mt-2 text-xs text-[#625D70]">
                                    Làm mới gọi OKX PI-USDT và lưu snapshot/audit.
                                    Dữ liệu lỗi hoặc quá cũ sẽ không được thay
                                    bằng giá khác.
                                </p>
                            </section>
                        )}

                        <section className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                            {errorMessage && (
                                <p className="text-sm text-red-700" role="alert">
                                    {errorMessage}
                                </p>
                            )}

                            {notice && (
                                <p className="text-sm text-green-700" role="status">
                                    {notice}
                                </p>
                            )}

                            <p className="text-xs leading-5 text-[#625D70]">
                                Thao tác được thực hiện bằng phiên Super Admin
                                hiện tại. Hệ thống vẫn kiểm tra quyền quản trị
                                và ghi nhật ký bảo mật.
                            </p>

                            <button
                                type="submit"
                                disabled={isBusy || isLoading}
                                className="mt-5 rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                            >
                                {isBusy ? "Đang xử lý…" : "Lưu cấu hình giá"}
                            </button>
                        </section>
                    </form>
                )}
            </div>
        </main>
    );
}
