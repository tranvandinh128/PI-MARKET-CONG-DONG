
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import { verifyStepUpPassword } from "@/lib/auth/step-up";
import { writeSecurityAudit } from "@/lib/auth/security-audit";
import {
    getAdminPricingSettings,
    PricingSettingsError,
    recordOkxMarketRate,
    saveGlobalPricingSettings,
    type AdminPricingSettings,
    type UpdatePricingInput,
} from "@/lib/pricing/settings";

interface OkxTickerResponse {
    code: string;
    data: Array<{
        instId: string;
        last: string;
        ts: string;
    }>;
}

function jsonResponse(
    data: Record<string, unknown>,
    status = 200,
): Response {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
        },
    });
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOkxTicker(
    value: unknown,
): value is OkxTickerResponse["data"][number] {
    return (
        isRecord(value) &&
        value.instId === "PI-USDT" &&
        typeof value.last === "string" &&
        typeof value.ts === "string" &&
        /^\d+$/.test(value.ts)
    );
}

async function readJsonBody(
    request: Request,
): Promise<Record<string, unknown> | null> {
    const rawLength = request.headers.get("Content-Length");
    if (rawLength !== null && Number(rawLength) > 4096) return null;

    try {
        const body: unknown = await request.json();
        return isRecord(body) ? body : null;
    } catch {
        return null;
    }
}

async function authorizeSuperAdmin(
    request: Request,
): Promise<{ userId: string } | { response: Response }> {
    try {
        const principal = await getAuthenticatedPrincipal(
            env.YEUPI_DB,
            request,
        );

        if (!principal) {
            return {
                response: jsonResponse(
                    {
                        success: false,
                        message:
                            "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
                        code: "UNAUTHENTICATED",
                    },
                    401,
                ),
            };
        }

        if (!principal.isSuperAdmin) {
            return {
                response: jsonResponse(
                    {
                        success: false,
                        message:
                            "Chỉ Super Admin được thay đổi giá toàn hệ thống.",
                        code: "FORBIDDEN",
                    },
                    403,
                ),
            };
        }

        return { userId: principal.userId };
    } catch (error) {
        console.error("Pricing authorization failed:", error);

        return {
            response: jsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh quyền quản trị.",
                    code: "AUTHORIZATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}

function mapPricingError(error: unknown): Response {
    if (error instanceof PricingSettingsError) {
        const status =
            error.code === "invalid_input"
                ? 400
                : error.code === "version_conflict"
                    ? 409
                    : 503;

        return jsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code.toUpperCase(),
            },
            status,
        );
    }

    console.error("Pricing settings operation failed:", error);

    return jsonResponse(
        {
            success: false,
            message: "Không thể xử lý cấu hình giá.",
            code: "PRICING_OPERATION_FAILED",
        },
        500,
    );
}

async function verifyAdminStepUp(
    request: Request,
    userId: string,
    body: Record<string, unknown>,
): Promise<Response | null> {
    if (
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length === 0
    ) {
        return jsonResponse(
            {
                success: false,
                message:
                    "Nhập lại mật khẩu để xác thực thao tác nhạy cảm.",
                code: "STEP_UP_REQUIRED",
            },
            400,
        );
    }

    try {
        await verifyStepUpPassword(
            env.YEUPI_DB,
            userId,
            body.stepUpPassword,
            request,
        );

        return null;
    } catch (error) {
        const status =
            error instanceof Error &&
                "code" in error &&
                error.code === "step_up_rate_limited"
                ? 429
                : 403;

        return jsonResponse(
            {
                success: false,
                message:
                    error instanceof Error
                        ? error.message
                        : "Xác thực lại không thành công.",
                code:
                    error instanceof Error && "code" in error
                        ? String(error.code).toUpperCase()
                        : "STEP_UP_FAILED",
            },
            status,
        );
    }
}

function parseUpdateInput(
    body: Record<string, unknown>,
): UpdatePricingInput | null {
    if (
        (body.pricingMode !== "FIXED" &&
            body.pricingMode !== "OKX_REFERENCE") ||
        (body.displayMode !== "PI" &&
            body.displayMode !== "VND" &&
            body.displayMode !== "BOTH") ||
        typeof body.enabled !== "boolean" ||
        (body.fixedVndPerPi !== null &&
            typeof body.fixedVndPerPi !== "string") ||
        (body.usdtVndRate !== null &&
            typeof body.usdtVndRate !== "string") ||
        (body.roundingMode !== null &&
            body.roundingMode !== "ceil" &&
            body.roundingMode !== "floor" &&
            body.roundingMode !== "half_up") ||
        (body.piDecimals !== null &&
            typeof body.piDecimals !== "number") ||
        (body.marketMaxAgeSeconds !== null &&
            typeof body.marketMaxAgeSeconds !== "number") ||
        typeof body.version !== "number"
    ) {
        return null;
    }

    return {
        pricingMode: body.pricingMode,
        displayMode: body.displayMode,
        enabled: body.enabled,
        fixedVndPerPi: body.fixedVndPerPi,
        usdtVndRate: body.usdtVndRate,
        roundingMode: body.roundingMode,
        piDecimals: body.piDecimals,
        marketMaxAgeSeconds: body.marketMaxAgeSeconds,
        version: body.version,
    };
}

function getPricingAuditConfig(settings: AdminPricingSettings) {
    return {
        pricingMode: settings.pricingMode,
        displayMode: settings.displayMode,
        enabled: settings.enabled,
        fixedVndPerPi: settings.fixedVndPerPi,
        usdtVndRate: settings.usdtVndRate,
        roundingMode: settings.roundingMode,
        piDecimals: settings.piDecimals,
        marketMaxAgeSeconds: settings.marketMaxAgeSeconds,
        version: settings.version,
        updatedAt: settings.updatedAt,
    };
}

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);
    if ("response" in authorization) return authorization.response;

    try {
        const settings = await getAdminPricingSettings(env.YEUPI_DB);

        return jsonResponse({
            success: true,
            settings,
        });
    } catch (error) {
        return mapPricingError(error);
    }
}

export async function PUT(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);
    if ("response" in authorization) return authorization.response;

    const body = await readJsonBody(request);
    const input = body ? parseUpdateInput(body) : null;

    if (!body || !input) {
        return jsonResponse(
            {
                success: false,
                message: "Cấu hình giá gửi lên không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    const stepUpFailure = await verifyAdminStepUp(
        request,
        authorization.userId,
        body,
    );

    if (stepUpFailure) return stepUpFailure;

    try {
        const previousSettings = await getAdminPricingSettings(
            env.YEUPI_DB,
        );

        await saveGlobalPricingSettings(
            env.YEUPI_DB,
            authorization.userId,
            input,
        );

        const updatedSettings = await getAdminPricingSettings(
            env.YEUPI_DB,
        );

        await writeSecurityAudit(
            env.YEUPI_DB,
            authorization.userId,
            "admin_pricing_updated",
            JSON.stringify({
                action: "global_pricing_settings_updated",
                before: getPricingAuditConfig(previousSettings),
                after: getPricingAuditConfig(updatedSettings),
            }),
            request,
        );

        return jsonResponse({
            success: true,
            settings: updatedSettings,
        });
    } catch (error) {
        return mapPricingError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);
    if ("response" in authorization) return authorization.response;

    const body = await readJsonBody(request);

    if (!body) {
        return jsonResponse(
            {
                success: false,
                message: "Yêu cầu không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    const stepUpFailure = await verifyAdminStepUp(
        request,
        authorization.userId,
        body,
    );

    if (stepUpFailure) return stepUpFailure;

    try {
        const current = await getAdminPricingSettings(env.YEUPI_DB);

        if (
            current.pricingMode !== "OKX_REFERENCE" ||
            current.marketMaxAgeSeconds === null
        ) {
            return jsonResponse(
                {
                    success: false,
                    message:
                        "Chọn chế độ OKX và cấu hình thời hạn dữ liệu trước khi làm mới.",
                    code: "MARKET_MODE_NOT_CONFIGURED",
                },
                409,
            );
        }

        const controller = new AbortController();
        const timeout = setTimeout(
            () => controller.abort(),
            8000,
        );

        let response: Response;

        try {
            response = await fetch(
                "https://www.okx.com/api/v5/market/ticker?instId=PI-USDT",
                {
                    headers: {
                        Accept: "application/json",
                    },
                    signal: controller.signal,
                },
            );
        } catch {
            throw new PricingSettingsError(
                "market_rate_unavailable",
                "Không thể kết nối tới OKX.",
            );
        } finally {
            clearTimeout(timeout);
        }

        if (!response.ok) {
            throw new PricingSettingsError(
                "market_rate_unavailable",
                "Không thể lấy dữ liệu tỷ giá từ OKX.",
            );
        }

        let payload: unknown;

        try {
            payload = await response.json();
        } catch {
            throw new PricingSettingsError(
                "market_rate_unavailable",
                "Phản hồi tỷ giá OKX không đọc được.",
            );
        }

        if (
            !isRecord(payload) ||
            payload.code !== "0" ||
            !Array.isArray(payload.data) ||
            payload.data.length === 0 ||
            !isOkxTicker(payload.data[0])
        ) {
            throw new PricingSettingsError(
                "market_rate_unavailable",
                "Phản hồi tỷ giá OKX không hợp lệ.",
            );
        }

        const ticker = payload.data[0];
        const timestamp = Number(ticker.ts);
        const ageMilliseconds = Date.now() - timestamp;

        if (
            !Number.isSafeInteger(timestamp) ||
            ageMilliseconds < 0 ||
            ageMilliseconds > current.marketMaxAgeSeconds * 1000
        ) {
            throw new PricingSettingsError(
                "market_rate_unavailable",
                "Dữ liệu OKX đã quá thời hạn cho phép.",
            );
        }

        const observedAt = new Date(timestamp).toISOString();

        await recordOkxMarketRate(
            env.YEUPI_DB,
            authorization.userId,
            ticker.last,
            observedAt,
        );

        const updatedSettings = await getAdminPricingSettings(
            env.YEUPI_DB,
        );

        await writeSecurityAudit(
            env.YEUPI_DB,
            authorization.userId,
            "admin_pricing_okx_refreshed",
            JSON.stringify({
                action: "okx_market_rate_refreshed",
                instrument: "PI-USDT",
                rate: ticker.last,
                observedAt,
                source: "OKX",
            }),
            request,
        );

        return jsonResponse({
            success: true,
            settings: updatedSettings,
        });
    } catch (error) {
        return mapPricingError(error);
    }
}
