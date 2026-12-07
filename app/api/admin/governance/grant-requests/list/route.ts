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
    listPendingGrantRequests,
} from "@/lib/auth/governance-service";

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
                message: "Vui lòng đăng nhập.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    const body = await readGovernanceJsonObject(request);
    if (
        !body ||
        typeof body.currentPassword !== "string" ||
        body.currentPassword.length < 1 ||
        body.currentPassword.length > 128
    ) {
        return governanceJsonResponse(
            {
                success: false,
                message: "Mật khẩu xác thực lại không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const requests = await listPendingGrantRequests(
            db,
            principal,
            body.currentPassword,
            request,
        );

        return governanceJsonResponse({
            success: true,
            requests,
        });
    } catch (error) {
        return governanceErrorResponse(error);
    }
}
