
import type { AIAssistantType } from "./types";
import {
    getDefaultAIUsageLimits,
    type AIUsageLimits,
} from "./usage-control";

interface D1Result {
    success: boolean;
    meta: {
        changes: number;
    };
}

interface D1QueryResult<T> {
    success: boolean;
    results: T[];
}

interface D1PreparedStatement {
    bind(...values: (string | number)[]): D1PreparedStatement;
    run(): Promise<D1Result>;
    all<T = Record<string, unknown>>(): Promise<D1QueryResult<T>>;
}

interface AIDatabase {
    prepare(query: string): D1PreparedStatement;
}

export interface AIUsageReservation {
    allowed: boolean;
    reservationId?: string;
    code: string;
    message: string;
    limits: AIUsageLimits;
}

export interface AIUsageTokenResult {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
}

export async function reserveAIUsage(
    db: AIDatabase,
    userId: string,
    assistantType: AIAssistantType,
    provider: string,
    model: string,
): Promise<AIUsageReservation> {
    const limits = getDefaultAIUsageLimits(assistantType);

    if (!userId || !provider || !model) {
        return {
            allowed: false,
            code: "AI_USAGE_INVALID_INPUT",
            message: "Thông tin ghi nhận sử dụng AI không hợp lệ.",
            limits,
        };
    }

    const reservationId = crypto.randomUUID();

    try {
        const result = await db.prepare(`
            INSERT INTO ai_usage_logs (
                id,
                user_id,
                assistant_type,
                provider,
                model
            )
            SELECT ?, ?, ?, ?, ?
            WHERE
                (
                    SELECT COUNT(*)
                    FROM ai_usage_logs
                    WHERE user_id = ?
                      AND assistant_type = ?
                      AND created_at >= datetime('now', '-1 minute')
                ) < ?
                AND
                (
                    SELECT COUNT(*)
                    FROM ai_usage_logs
                    WHERE user_id = ?
                      AND assistant_type = ?
                      AND date(created_at, '+7 hours')
                          = date('now', '+7 hours')
                ) < ?
        `).bind(
            reservationId,
            userId,
            assistantType,
            provider,
            model,
            userId,
            assistantType,
            limits.maxRequestsPerMinute,
            userId,
            assistantType,
            limits.maxRequestsPerDay,
        ).run();

        if (!result.success) {
            throw new Error("AI_USAGE_DATABASE_WRITE_FAILED");
        }

        if (result.meta.changes !== 1) {
            return {
                allowed: false,
                code: "AI_USAGE_LIMIT_EXCEEDED",
                message: "Bạn đã đạt giới hạn sử dụng AI. Vui lòng thử lại sau.",
                limits,
            };
        }

        return {
            allowed: true,
            reservationId,
            code: "AI_USAGE_RESERVED",
            message: "Đã ghi nhận lượt sử dụng AI.",
            limits,
        };
    } catch (error) {
        console.error("AI usage reservation failed.", error);

        return {
            allowed: false,
            code: "AI_USAGE_UNAVAILABLE",
            message: "Không thể xác minh hạn mức AI. Vui lòng thử lại sau.",
            limits,
        };
    }
}

export async function completeAIUsage(
    db: AIDatabase,
    reservationId: string,
    userId: string,
    usage: AIUsageTokenResult | undefined,
): Promise<boolean> {
    if (!reservationId || !userId) {
        return false;
    }

    const inputTokens = Math.max(
        0,
        Math.trunc(usage?.inputTokens ?? 0),
    );

    const outputTokens = Math.max(
        0,
        Math.trunc(usage?.outputTokens ?? 0),
    );

    const totalTokens = Math.max(
        0,
        Math.trunc(
            usage?.totalTokens ?? inputTokens + outputTokens,
        ),
    );

    try {
        const result = await db.prepare(`
            UPDATE ai_usage_logs
            SET
                input_tokens = ?,
                output_tokens = ?,
                total_tokens = ?
            WHERE id = ?
              AND user_id = ?
        `).bind(
            inputTokens,
            outputTokens,
            totalTokens,
            reservationId,
            userId,
        ).run();

        return result.success && result.meta.changes === 1;
    } catch (error) {
        console.error("AI usage completion failed.", error);
        return false;
    }
}

export async function getAIUsageSnapshot(
    db: AIDatabase,
    userId: string,
    assistantType: AIAssistantType,
): Promise<{
    requestsThisMinute: number;
    requestsToday: number;
}> {
    const result = await db.prepare(`
        SELECT
            COALESCE(SUM(
                CASE
                    WHEN created_at >= datetime('now', '-1 minute')
                    THEN 1 ELSE 0
                END
            ), 0) AS requestsThisMinute,
            COUNT(*) AS requestsToday
        FROM ai_usage_logs
        WHERE user_id = ?
          AND assistant_type = ?
          AND date(created_at, '+7 hours')
              = date('now', '+7 hours')
    `).bind(userId, assistantType).all<{
        requestsThisMinute: number;
        requestsToday: number;
    }>();

    if (!result.success || !result.results[0]) {
        throw new Error("AI_USAGE_SNAPSHOT_UNAVAILABLE");
    }

    return {
        requestsThisMinute: Number(
            result.results[0].requestsThisMinute,
        ),
        requestsToday: Number(
            result.results[0].requestsToday,
        ),
    };
}