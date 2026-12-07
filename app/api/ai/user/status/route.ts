export async function GET(): Promise<Response> {
    return Response.json(
        {
            success: true,
            enabled: false,
            code: "AI_USER_DISABLED",
            message: "Trợ lý AI người dùng chưa được bật.",
        },
        {
            headers: {
                "Cache-Control": "no-store",
            },
        },
    );
}
