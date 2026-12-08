import type { AuthorizationDatabase } from "@/lib/auth/governance-runtime";

interface AuditMutationResult {
    meta: {
        changes: number;
    };
}

export async function writeSecurityAudit(
    db: AuthorizationDatabase,
    userId: string,
    eventType: string,
    description: string,
    request: Request,
): Promise<void> {
    if (
        !userId.trim() ||
        !eventType.trim() ||
        !description.trim() ||
        description.length > 2000
    ) {
        throw new Error("Invalid security audit input.");
    }

    const result = await db
        .prepare(
            `INSERT INTO security_audit_logs (
                id,
                user_id,
                event_type,
                description,
                ip_address,
                user_agent
            ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(
            crypto.randomUUID(),
            userId,
            eventType,
            description,
            request.headers.get("CF-Connecting-IP")?.slice(0, 64) ?? null,
            request.headers.get("User-Agent")?.slice(0, 200) ?? null,
        )
        .run<AuditMutationResult>();

    if (result.meta.changes !== 1) {
        throw new Error("Security audit record was not written.");
    }
}
