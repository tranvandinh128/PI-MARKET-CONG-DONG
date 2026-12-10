
interface MutationResult {
    meta: {
        changes: number;
    };
}

interface CountResult {
    total: number;
}

const PURGE_BATCH_SIZE = 1000;
const MAX_PURGE_BATCHES = 100;

async function getEligibleAIConversationCount(
    db: D1Database,
): Promise<number> {
    const result = await db
        .prepare(
            `SELECT COUNT(*) AS total
             FROM ai_conversations
             WHERE deleted_at IS NOT NULL
               AND purge_after IS NOT NULL
               AND julianday(purge_after) <= julianday('now')`,
        )
        .first<CountResult>();

    return result?.total ?? 0;
}

/**
 * Xóa vật lý các cuộc trò chuyện AI đã bị ẩn
 * và đã hết thời hạn lưu trữ 30 ngày.
 *
 * Tin nhắn liên quan được xóa theo ON DELETE CASCADE.
 */
export async function purgeExpiredAIConversations(
    db: D1Database,
): Promise<number> {
    let deleted = 0;

    for (
        let batch = 0;
        batch < MAX_PURGE_BATCHES;
        batch += 1
    ) {
        const result = await db
            .prepare(
                `DELETE FROM ai_conversations
                 WHERE id IN (
                     SELECT id
                     FROM ai_conversations
                     WHERE deleted_at IS NOT NULL
                       AND purge_after IS NOT NULL
                       AND julianday(purge_after) <= julianday('now')
                     ORDER BY purge_after, id
                     LIMIT ?
                 )`,
            )
            .bind(PURGE_BATCH_SIZE)
            .run<MutationResult>();

        deleted += result.meta.changes;

        if (result.meta.changes < PURGE_BATCH_SIZE) {
            return deleted;
        }
    }

    const remaining =
        await getEligibleAIConversationCount(db);

    if (remaining > 0) {
        throw new Error(
            `AI conversation retention purge reached its batch limit with ${remaining} eligible conversations remaining.`,
        );
    }

    return deleted;
}
