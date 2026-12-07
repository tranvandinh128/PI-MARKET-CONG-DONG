import { env } from "cloudflare:workers";
import {
    getAuthenticatedPrincipal,
} from "@/lib/auth/authorization";
import { verifyStepUpPassword } from "@/lib/auth/step-up";
import {
    getSupportPolicyGate,
    listSupportPolicyVersions,
    SupportPolicyError,
    updateSupportPolicyGate,
    type SupportPolicyUpdate,
} from "@/lib/support/policy-gate";

interface PolicyBody extends SupportPolicyUpdate {
    stepUpPassword: string;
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
                        message: "Chỉ Super Admin được quản lý chính sách hỗ trợ.",
                        code: "FORBIDDEN",
                    },
                    403,
                ),
            };
        }
        return { userId: principal.userId };
    } catch (error) {
        console.error("Support policy authorization failed:", error);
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

async function readJsonBody(
    request: Request,
): Promise<Record<string, unknown> | null> {
    const rawContentLength = request.headers.get("Content-Length");
    const contentLength =
        rawContentLength === null ? null : Number(rawContentLength);
    if (
        contentLength !== null &&
        Number.isFinite(contentLength) &&
        contentLength > 40000
    ) {
        return null;
    }

    try {
        const rawBody = await request.text();
        if (new TextEncoder().encode(rawBody).byteLength > 40000) {
            return null;
        }
        const body: unknown = JSON.parse(rawBody);
        return isRecord(body) ? body : null;
    } catch {
        return null;
    }
}

function isPolicyBody(
    value: Record<string, unknown>,
): value is Record<string, unknown> & PolicyBody {
    return (
        typeof value.stepUpPassword === "string" &&
        value.stepUpPassword.length >= 1 &&
        value.stepUpPassword.length <= 128 &&
        (value.caseRetentionDays === null ||
            typeof value.caseRetentionDays === "number") &&
        typeof value.caseRetentionPolicy === "string" &&
        typeof value.caseRetentionApproved === "boolean" &&
        typeof value.severitySlaPolicy === "string" &&
        typeof value.severitySlaApproved === "boolean" &&
        typeof value.assignmentPolicy === "string" &&
        typeof value.assignmentApproved === "boolean" &&
        typeof value.attachmentPolicy === "string" &&
        typeof value.attachmentApproved === "boolean" &&
        typeof value.emailPolicy === "string" &&
        typeof value.emailApproved === "boolean" &&
        typeof value.aiPolicy === "string" &&
        typeof value.aiApproved === "boolean"
    );
}

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);
    if ("response" in authorization) return authorization.response;

    try {
        const [policy, versions] = await Promise.all([
            getSupportPolicyGate(env.YEUPI_DB),
            listSupportPolicyVersions(env.YEUPI_DB),
        ]);
        if (!policy) {
            return jsonResponse(
                {
                    success: false,
                    message: "Chưa khởi tạo hồ sơ chính sách hỗ trợ.",
                    code: "POLICY_GATE_UNAVAILABLE",
                },
                503,
            );
        }
        return jsonResponse({ success: true, policy, versions });
    } catch (error) {
        console.error("Support policy query failed:", error);
        return jsonResponse(
            {
                success: false,
                message: "Không thể tải hồ sơ chính sách hỗ trợ.",
                code: "POLICY_GATE_UNAVAILABLE",
            },
            503,
        );
    }
}

export async function PUT(request: Request): Promise<Response> {
    const authorization = await authorizeSuperAdmin(request);
    if ("response" in authorization) return authorization.response;

    const body = await readJsonBody(request);
    if (!body || !isPolicyBody(body)) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin chính sách hỗ trợ không hợp lệ.",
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
        const {
            stepUpPassword: _stepUpPassword,
            ...policy
        } = body;
        await updateSupportPolicyGate(
            env.YEUPI_DB,
            authorization.userId,
            policy,
        );
        const current = await getSupportPolicyGate(env.YEUPI_DB);
        if (!current) {
            throw new Error("Support policy gate disappeared after update.");
        }
        return jsonResponse({ success: true, policy: current });
    } catch (error) {
        if (error instanceof SupportPolicyError) {
            return jsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                400,
            );
        }
        console.error("Support policy update failed:", error);
        return jsonResponse(
            {
                success: false,
                message: "Không thể lưu hồ sơ chính sách hỗ trợ.",
                code: "POLICY_UPDATE_FAILED",
            },
            500,
        );
    }
}
