import { env } from "cloudflare:workers";
import {
    getAuthenticatedPrincipal,
} from "@/lib/auth/authorization";
import {
    governanceErrorResponse,
    governanceJsonResponse,
    readGovernanceJsonObject,
} from "@/lib/auth/governance-http";
import {
    createGrantRequest,
} from "@/lib/auth/governance-service";

const SCOPE_TYPES = [
    "global",
    "user",
    "seller_application",
    "shop",
    "product",
    "category",
] as const;

export async function POST(request: Request): Promise<Response> {
    const db = env.YEUPI_DB;
    let principal: Awaited<ReturnType<typeof getAuthenticatedPrincipal>>;
    try {
        principal = await getAuthenticatedPrincipal(db, request);
    } catch (error) {
        return governanceErrorResponse(error);
    }

    if (!principal) {
        return governanceJsonResponse(
            {
                success: false,
                message: "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    const body = await readGovernanceJsonObject(request);
    const scopeType =
        typeof body?.scopeType === "string"
            ? SCOPE_TYPES.find((value) => value === body.scopeType)
            : undefined;

    if (!body) {
        return governanceJsonResponse(
            {
                success: false,
                message: "Dữ liệu yêu cầu không hợp lệ hoặc vượt quá giới hạn.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    if (
        typeof body.targetUserId !== "string" ||
        body.targetUserId.length === 0 ||
        body.targetUserId.length > 128 ||
        typeof body.permissionCode !== "string" ||
        body.permissionCode.length > 128 ||
        !scopeType ||
        !(
            body.scopeId === null ||
            (
                typeof body.scopeId === "string" &&
                body.scopeId.length <= 256
            )
        ) ||
        typeof body.expiresAt !== "string" ||
        body.expiresAt.length > 64 ||
        typeof body.reason !== "string" ||
        body.reason.length > 2000
    ) {
        return governanceJsonResponse(
            {
                success: false,
                message: "Thiếu hoặc sai định dạng thông tin yêu cầu.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const environmentAlias: unknown = Reflect.get(
            env,
            "GOVERNANCE_ENVIRONMENT_ALIAS",
        );
        const result = await createGrantRequest(
            db,
            principal,
            environmentAlias,
            {
                targetUserId: body.targetUserId,
                permissionCode: body.permissionCode,
                scopeType,
                scopeId: body.scopeId,
                expiresAt: body.expiresAt,
                reason: body.reason,
            },
        );

        return governanceJsonResponse(
            {
                success: true,
                request: result,
            },
            201,
        );
    } catch (error) {
        return governanceErrorResponse(error);
    }
}
