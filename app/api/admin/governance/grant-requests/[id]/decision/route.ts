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
    decideGrantRequest,
} from "@/lib/auth/governance-service";

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(
    request: Request,
    context: RouteContext,
): Promise<Response> {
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
                message: "Vui lòng đăng nhập.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    const body = await readGovernanceJsonObject(request);
    if (
        !body ||
        (body.decision !== "approved" && body.decision !== "rejected") ||
        typeof body.reason !== "string" ||
        body.reason.length > 2000 ||
        typeof body.currentPassword !== "string" ||
        body.currentPassword.length < 1 ||
        body.currentPassword.length > 128
    ) {
        return governanceJsonResponse(
            {
                success: false,
                message: "Dữ liệu quyết định hoặc xác thực lại không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const { id } = await context.params;
        const environmentAlias: unknown = Reflect.get(
            env,
            "GOVERNANCE_ENVIRONMENT_ALIAS",
        );
        const result = await decideGrantRequest(
            db,
            principal,
            environmentAlias,
            id,
            body.decision,
            body.reason,
            body.currentPassword,
            request,
        );

        return governanceJsonResponse({
            success: true,
            decision: result,
        });
    } catch (error) {
        return governanceErrorResponse(error);
    }
}
