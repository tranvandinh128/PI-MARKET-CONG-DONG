import { env } from "cloudflare:workers";
import {
    getAuthenticatedPrincipal,
} from "@/lib/auth/authorization";
import {
    createSellerApplication,
    getOwnSellerApplications,
    SellerApplicationError,
    type SellerBusinessType,
} from "@/lib/seller/applications";

interface VerifiedEmailRecord {
    email: string;
}

interface JsonBody {
    applicantName?: unknown;
    phone?: unknown;
    businessType?: unknown;
    businessName?: unknown;
}

const BUSINESS_TYPES: readonly SellerBusinessType[] = [
    "individual",
    "household_business",
    "company",
    "cooperative",
];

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

async function getPrincipal(
    request: Request,
): Promise<
    | { userId: string }
    | { response: Response }
> {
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

        return { userId: principal.userId };
    } catch (error) {
        console.error("Seller application session check failed:", error);
        return {
            response: jsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh phiên đăng nhập.",
                    code: "AUTHENTICATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

async function readJsonBody(request: Request): Promise<JsonBody | null> {
    const rawContentLength = request.headers.get("Content-Length");
    const contentLength =
        rawContentLength === null ? null : Number(rawContentLength);
    if (
        contentLength !== null &&
        Number.isFinite(contentLength) &&
        contentLength > 8192
    ) {
        return null;
    }

    try {
        const body: unknown = await request.json();
        return isRecord(body) ? body : null;
    } catch {
        return null;
    }
}

function mapSellerApplicationError(error: unknown): Response {
    if (error instanceof SellerApplicationError) {
        return jsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code,
            },
            error.code === "invalid_input" ? 400 : 409,
        );
    }

    console.error("Seller application operation failed:", error);
    return jsonResponse(
        {
            success: false,
            message: "Không thể xử lý hồ sơ đăng ký người bán.",
            code: "SELLER_APPLICATION_ERROR",
        },
        500,
    );
}

export async function GET(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    try {
        const applications = await getOwnSellerApplications(
            env.YEUPI_DB,
            authenticated.userId,
        );

        return jsonResponse({
            success: true,
            applications,
        });
    } catch (error) {
        return mapSellerApplicationError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    const businessType =
        typeof body?.businessType === "string"
            ? BUSINESS_TYPES.find((value) => value === body.businessType)
            : undefined;

    if (
        !body ||
        typeof body.applicantName !== "string" ||
        typeof body.phone !== "string" ||
        !businessType ||
        !(
            body.businessName === undefined ||
            body.businessName === null ||
            typeof body.businessName === "string"
        )
    ) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin hồ sơ không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const verifiedEmail = await env.YEUPI_DB
            .prepare(
                `SELECT a.email
                 FROM user_auth_methods a
                 INNER JOIN users u ON u.id = a.user_id
                 WHERE a.user_id = ?
                   AND a.provider = 'email'
                   AND a.verified_at IS NOT NULL
                   AND a.email IS NOT NULL
                   AND u.status = 'active'
                   AND u.email_verified = 1
                 ORDER BY a.is_primary DESC
                 LIMIT 1`,
            )
            .bind(authenticated.userId)
            .first<VerifiedEmailRecord>();

        if (!verifiedEmail) {
            return jsonResponse(
                {
                    success: false,
                    message: "Cần có email đã xác minh để gửi hồ sơ.",
                    code: "VERIFIED_EMAIL_REQUIRED",
                },
                403,
            );
        }

        const application = await createSellerApplication(
            env.YEUPI_DB,
            authenticated.userId,
            verifiedEmail.email,
            {
                applicantName: body.applicantName,
                phone: body.phone,
                businessType,
                businessName:
                    typeof body.businessName === "string"
                        ? body.businessName
                        : null,
            },
        );

        return jsonResponse(
            {
                success: true,
                application,
            },
            201,
        );
    } catch (error) {
        return mapSellerApplicationError(error);
    }
}
