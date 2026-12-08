
import { env } from "cloudflare:workers";
import { verifyStepUpPassword } from "@/lib/auth/step-up";
import { listRegistrationRecords } from "@/lib/registration/demand-registration";
import {
    authorizeRegistrationSuperAdmin,
    readJsonRecord,
    registrationJsonResponse,
} from "@/lib/registration/registration-http";

function csvCell(value: string | number): string {
    const raw = String(value);
    const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${text.replace(/"/g, '""')}"`;
}

export async function POST(request: Request): Promise<Response> {
    const authorization = await authorizeRegistrationSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readJsonRecord(request);
    if (
        !body ||
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length < 1 ||
        body.stepUpPassword.length > 128 ||
        (body.format !== "json" && body.format !== "csv") ||
        (body.offset !== undefined &&
            (typeof body.offset !== "number" ||
                !Number.isSafeInteger(body.offset) ||
                body.offset < 0 ||
                body.offset > 100000)) ||
        (body.limit !== undefined &&
            (typeof body.limit !== "number" ||
                !Number.isSafeInteger(body.limit) ||
                body.limit < 1 ||
                body.limit > 500))
    ) {
        return registrationJsonResponse(
            {
                success: false,
                message: "Yêu cầu xem/xuất dữ liệu không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await verifyStepUpPassword(
            env.YEUPI_DB,
            authorization.principal.userId,
            body.stepUpPassword,
            request,
        );
    } catch (error) {
        const limited =
            error instanceof Error &&
            "code" in error &&
            error.code === "step_up_rate_limited";

        return registrationJsonResponse(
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

    const format = body.format;

    try {
        const result = await listRegistrationRecords(
            env.YEUPI_DB,
            authorization.principal.userId,
            {
                offset: typeof body.offset === "number" ? body.offset : 0,
                limit: typeof body.limit === "number" ? body.limit : 100,
                eventCode:
                    format === "csv" ? "admin.exported" : "admin.viewed",
            },
        );

        if (format === "csv") {
            const rows = [
                [
                    "id",
                    "full_name",
                    "phone",
                    "email",
                    "province",
                    "quantity",
                    "preferred_delivery_time",
                    "consent_version",
                    "consent_at",
                    "created_at",
                ],
                ...result.records.map((record) => [
                    record.id,
                    record.full_name,
                    record.phone,
                    record.email,
                    record.province,
                    record.quantity,
                    record.preferred_delivery_time,
                    record.consent_version,
                    record.consent_at,
                    record.created_at,
                ]),
            ];

            const csv = rows
                .map((row) => row.map(csvCell).join(","))
                .join("\r\n");

            return new Response(`\uFEFF${csv}`, {
                headers: {
                    "Cache-Control": "no-store",
                    "Content-Type": "text/csv; charset=utf-8",
                    "Content-Disposition":
                        "attachment; filename=\"registration-export.csv\"",
                },
            });
        }

        return registrationJsonResponse({
            success: true,
            records: result.records,
            total: result.total,
            offset: typeof body.offset === "number" ? body.offset : 0,
            limit: typeof body.limit === "number" ? body.limit : 100,
        });
    } catch (error) {
        console.error("Registration records admin query failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Không thể tải dữ liệu đăng ký.",
                code: "REGISTRATION_RECORDS_UNAVAILABLE",
            },
            503,
        );
    }
}
