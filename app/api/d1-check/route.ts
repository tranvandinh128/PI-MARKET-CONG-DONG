
import { env } from "cloudflare:workers";

export async function GET() {
    try {
        const result = await env.PI_MARKET_DB
            .prepare("SELECT 1 AS connection_test")
            .first();

        return Response.json({
            success: true,
            database: "pi-market-community",
            connection: "connected",
            test: result,
        });
    } catch (error) {
        return Response.json(
            {
                success: false,
                connection: "failed",
                error: error instanceof Error ? error.message : String(error),
            },
            { status: 500 }
        );
    }
}
