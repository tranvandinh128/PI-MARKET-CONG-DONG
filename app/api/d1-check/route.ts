
import { env } from "cloudflare:workers";

export async function GET() {
    try {
        const result = await env.YEUPI_DB
            .prepare("SELECT 1 AS connection_test")
            .first();

        return Response.json({
            success: true,
            database: "yeupi-db",
            connection: "connected",
            test: result,
        });
    } catch (error) {
        return Response.json(
            {
                success: false,
                database: "yeupi-db",
                connection: "failed",
                error: error instanceof Error ? error.message : String(error),
            },
            { status: 500 },
        );
    }
}
