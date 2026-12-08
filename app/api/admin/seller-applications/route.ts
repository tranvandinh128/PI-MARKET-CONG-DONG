
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import { verifyStepUpPassword } from "@/lib/auth/step-up";
import {
    decideSellerApplication,
    listPendingSellerApplications,
    SellerApplicationError,
} from "@/lib/seller/applications";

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
                        message: "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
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
                        message: "Chỉ Super Admin được xét duyệt hồ sơ người bán.",
                        code: "FORBIDDEN",
                    },
                    403,
                ),
            };
        }

        return { userId: principal.userId };
    } catch (error) {
        console.error("Seller application authorization failed:", error);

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

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);

    if ("response" in authorization) {
        return authorization.response;
    }

    try {
        const applications = await listPendingSellerApplications(
            env.YEUPI_DB,
        );

        return jsonResponse({
            success: true,
            applications,
        });
    } catch (error) {
        console.error("Pending seller application query failed:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể tải danh sách hồ sơ người bán.",
                code: "SELLER_APPLICATIONS_UNAVAILABLE",
            },
            503,
        );
    }
}

export async function POST(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);

    if ("response" in authorization) {
        return authorization.response;
    }

    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Yêu cầu không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    if (
        !isRecord(body) ||
        typeof body.applicationId !== "string" ||
        (body.decision !== "approved" && body.decision !== "rejected") ||
        typeof body.reviewNote !== "string" ||
        typeof body.stepUpPassword !== "string"
    ) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin xét duyệt hồ sơ không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await verifyStepUpPassword(
            env.YEUPI_DB,
            authorization.userId,
            body.stepUpPassword,
            request,
        );
    } catch (error) {
        const limited =
            error instanceof Error &&
            "code" in error &&
            error.code === "step_up_rate_limited";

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
            limited ? 429 : 403,
        );
    }

    try {
        await decideSellerApplication(
            env.YEUPI_DB,
            authorization.userId,
            body.applicationId,
            body.decision,
            body.reviewNote,
        );

        return jsonResponse({
            success: true,
            message:
                body.decision === "approved"
                    ? "Đã duyệt hồ sơ và cấp vai trò người bán."
                    : "Đã từ chối hồ sơ người bán.",
        });
    } catch (error) {
        if (error instanceof SellerApplicationError) {
            return jsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                error.code === "invalid_input" ? 400 : 409,
            );
        }

        console.error("Seller application decision failed:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể ghi quyết định xét duyệt hồ sơ người bán.",
                code: "SELLER_APPLICATION_REVIEW_FAILED",
            },
            500,
        );
    }
}
