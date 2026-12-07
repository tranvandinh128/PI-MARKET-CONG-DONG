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

async function getEligibleSupportCaseCount(
    db: D1Database,
): Promise<number> {
    const result = await db
        .prepare(
            `SELECT COUNT(*) AS total
             FROM support_cases support_case
             JOIN support_policy_gate policy ON policy.id = 1
             WHERE policy.case_retention_approved = 1
               AND policy.case_retention_days IS NOT NULL
               AND support_case.status = 'closed'
               AND support_case.closed_at IS NOT NULL
               AND julianday(support_case.closed_at)
                   + policy.case_retention_days <= julianday('now')`,
        )
        .first<CountResult>();
    return result?.total ?? 0;
}

export async function purgeExpiredSupportCases(
    db: D1Database,
): Promise<number> {
    let deleted = 0;

    for (let batch = 0; batch < MAX_PURGE_BATCHES; batch += 1) {
        const result = await db
            .prepare(
                `DELETE FROM support_cases
                 WHERE id IN (
                     SELECT support_case.id
                     FROM support_cases support_case
                     JOIN support_policy_gate policy ON policy.id = 1
                     WHERE policy.case_retention_approved = 1
                       AND policy.case_retention_days IS NOT NULL
                       AND support_case.status = 'closed'
                       AND support_case.closed_at IS NOT NULL
                       AND julianday(support_case.closed_at)
                           + policy.case_retention_days <= julianday('now')
                     ORDER BY support_case.closed_at, support_case.id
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

    const remaining = await getEligibleSupportCaseCount(db);
    if (remaining > 0) {
        throw new Error(
            `Support retention purge reached its batch limit with ${remaining} eligible cases remaining.`,
        );
    }
    return deleted;
}
