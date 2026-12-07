import {
    AuthorizationDeniedError,
} from "@/lib/auth/authorization";
import {
    GovernanceRuntimeError,
} from "@/lib/auth/governance-runtime";
import {
    GovernanceServiceError,
} from "@/lib/auth/governance-service";
import {
    StepUpAuthenticationError,
} from "@/lib/auth/step-up";

export function governanceJsonResponse(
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

export async function readGovernanceJsonObject(
    request: Request,
): Promise<Record<string, unknown> | null> {
    const rawContentLength = request.headers.get("Content-Length");
    const contentLength =
        rawContentLength === null ? null : Number(rawContentLength);
    if (
        contentLength !== null &&
        Number.isFinite(contentLength) &&
        contentLength > 16_384
    ) {
        return null;
    }

    const reader = request.body?.getReader();
    if (!reader) {
        return null;
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            totalBytes += value.byteLength;
            if (totalBytes > 16_384) {
                await reader.cancel();
                return null;
            }

            chunks.push(value);
        }
    } catch {
        return null;
    } finally {
        reader.releaseLock();
    }

    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }

    try {
        const value: unknown = JSON.parse(
            new TextDecoder("utf-8", { fatal: true }).decode(bytes),
        );
        if (!isRecord(value)) {
            return null;
        }

        return value;
    } catch {
        return null;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export function governanceErrorResponse(error: unknown): Response {
    if (error instanceof GovernanceServiceError) {
        return governanceJsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code,
            },
            error.code === "invalid_input" ? 400 : 409,
        );
    }

    if (error instanceof StepUpAuthenticationError) {
        return governanceJsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code,
            },
            error.code === "step_up_rate_limited" ? 429 : 401,
        );
    }

    if (error instanceof AuthorizationDeniedError) {
        return governanceJsonResponse(
            {
                success: false,
                message: error.message,
                code: "FORBIDDEN",
            },
            403,
        );
    }

    if (error instanceof GovernanceRuntimeError) {
        return governanceJsonResponse(
            {
                success: false,
                message: "Governance runtime chưa được cấu hình đầy đủ.",
                code: "GOVERNANCE_NOT_CONFIGURED",
            },
            503,
        );
    }

    console.error("Governance API error:", error);
    return governanceJsonResponse(
        {
            success: false,
            message: "Không thể hoàn tất thao tác quản trị.",
            code: "GOVERNANCE_ERROR",
        },
        500,
    );
}
