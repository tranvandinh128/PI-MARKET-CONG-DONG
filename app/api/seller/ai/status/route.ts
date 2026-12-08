
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    getActiveSellerShopId,
    SellerProductError,
} from "@/lib/seller/products";

import { runAICore } from "@/lib/ai/core";
import {
    createAIProvider,
    getAIProviderName,
} from "@/lib/ai/provider-factory";
import { isAIEnabledOnServer } from "@/lib/ai/server-config";
import {
    getAIUsageSnapshot,
    reserveAIUsage,
    completeAIUsage,
} from "@/lib/ai/usage-store";

import type {
    AIRequest,
    AIUserContext,
} from "@/lib/ai/types";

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

async function authenticateSeller(request: Request) {
    const principal = await getAuthenticatedPrincipal(
        env.YEUPI_DB,
        request,
    );

    if (!principal) {
        return {
            error: jsonResponse({
                success: false,
                message: "Vui lòng đăng nhập.",
                code: "UNAUTHENTICATED",
            }, 401),
        };
    }

    try {
        const shopId = await getActiveSellerShopId(
            env.YEUPI_DB,
            principal.userId,
        );

        return {
            principal,
            shopId,
        };
    } catch (error) {
        if (error instanceof SellerProductError) {
            return {
                error: jsonResponse({
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                }, error.code === "no_active_shop" ? 403 : 400),
            };
        }

        console.error("Seller AI authorization failed.", error);

        return {
            error: jsonResponse({
                success: false,
                message: "Không thể xác minh gian hàng.",
                code: "SELLER_AUTHORIZATION_UNAVAILABLE",
            }, 500),
        };
    }
}

export async function GET(request: Request): Promise<Response> {
    try {
        const auth = await authenticateSeller(request);

        if (auth.error) return auth.error;

        const enabled =
            isAIEnabledOnServer() &&
            getAIProviderName() === "google";

        return jsonResponse({
            success: true,
            enabled,
            provider: "google",
            assistantType: "seller",
            message: enabled
                ? "Trợ lý AI người bán đã sẵn sàng."
                : "Trợ lý AI đang chờ kích hoạt trên máy chủ.",
            limits: {
                requestsPerDay: 200,
                requestsPerMinute: 10,
            },
        });
    } catch (error) {
        console.error("Seller AI status failed.", error);

        return jsonResponse({
            success: false,
            code: "SELLER_AI_STATUS_UNAVAILABLE",
            message: "Không thể kiểm tra trạng thái AI.",
        }, 500);
    }
}

export async function POST(request: Request): Promise<Response> {
    try {
        // 1. Xác thực tài khoản và gian hàng.
        const auth = await authenticateSeller(request);

        if (auth.error) return auth.error;

        const { principal } = auth;

        // 2. Chỉ cho phép Google Gemini.
        // Không tự chuyển sang nhà cung cấp trả phí.
        if (getAIProviderName() !== "google") {
            return jsonResponse({
                success: false,
                code: "FREE_PROVIDER_REQUIRED",
                message: "Hệ thống hiện chỉ cho phép sử dụng Google Gemini.",
            }, 503);
        }

        if (!isAIEnabledOnServer()) {
            return jsonResponse({
                success: false,
                code: "AI_SELLER_DISABLED",
                message: "Trợ lý AI người bán chưa được kích hoạt.",
            }, 503);
        }

        // 3. Đọc nội dung yêu cầu.
        let body: Record<string, unknown>;

        try {
            body = await request.json() as Record<string, unknown>;
        } catch {
            return jsonResponse({
                success: false,
                code: "INVALID_JSON",
                message: "Dữ liệu gửi lên không hợp lệ.",
            }, 400);
        }

        if (
            typeof body.message !== "string" ||
            !body.message.trim() ||
            body.message.length > 12000
        ) {
            return jsonResponse({
                success: false,
                code: "INVALID_MESSAGE",
                message: "Nội dung câu hỏi không hợp lệ hoặc quá dài.",
            }, 400);
        }

        const conversationId =
            typeof body.conversationId === "string"
                ? body.conversationId
                : undefined;

        // 4. Tạo ngữ cảnh từ tài khoản đã xác thực.
        // Không nhận userId hoặc permissions từ trình duyệt.
        const context: AIUserContext = {
            userId: principal.userId,
            assistantType: "seller",
            permissions: ["ai:seller"],
        };

        const aiRequest: AIRequest = {
            assistantType: "seller",
            message: body.message,
            conversationId,
        };

        // 5. Lấy thống kê sử dụng hiện tại từ D1.
        const snapshot = await getAIUsageSnapshot(
            env.YEUPI_DB,
            principal.userId,
            "seller",
        );

        // 6. Đặt trước một lượt sử dụng trong D1.
        const reservation = await reserveAIUsage(
            env.YEUPI_DB,
            principal.userId,
            "seller",
            "google",
            "gemini-default",
        );

        if (!reservation.allowed) {
            const status =
                reservation.code === "AI_USAGE_LIMIT_EXCEEDED"
                    ? 429
                    : 503;

            return jsonResponse({
                success: false,
                code: reservation.code,
                message: reservation.message,
                limits: reservation.limits,
            }, status);
        }

        // 7. Gọi bộ xử lý AI.
        const result = await runAICore({
            request: aiRequest,
            context,
            provider: createAIProvider(),
            usageSnapshot: snapshot,
        });

        // 8. Ghi nhận số token thực tế nếu AI xử lý thành công.
        if (result.success && reservation.reservationId) {
            const completed = await completeAIUsage(
                env.YEUPI_DB,
                reservation.reservationId,
                principal.userId,
                result.usage ?? {},
            );

            if (!completed) {
                console.error(
                    "Không thể cập nhật thống kê token AI Seller.",
                );
            }
        }

        // 9. Trả kết quả cho giao diện.
        return jsonResponse({
            success: result.success,
            message: result.message,
            conversationId: result.conversationId,
            provider: result.provider,
            model: result.model,
            usage: result.usage,
            limits: {
                requestsPerDay: 200,
                requestsPerMinute: 10,
            },
        }, result.success ? 200 : 502);

    } catch (error) {
        console.error("Seller AI request failed.", error);

        return jsonResponse({
            success: false,
            code: "SELLER_AI_REQUEST_FAILED",
            message: "AI chưa thể xử lý yêu cầu. Vui lòng thử lại sau.",
        }, 500);
    }
}
