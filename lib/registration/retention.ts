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

async function getEligibleRegistrationCount(
    db: D1Database,
): Promise<number> {
    const result = await db
        .prepare(
            `SELECT COUNT(*) AS total
             FROM demand_registrations registration
             JOIN registration_campaigns campaign
               ON campaign.id = registration.campaign_id
             WHERE campaign.status = 'closed'
               AND campaign.closed_at IS NOT NULL
               AND julianday(campaign.closed_at) + campaign.retention_days
                   <= julianday('now')`,
        )
        .first<CountResult>();
    return result?.total ?? 0;
}

export async function purgeExpiredDemandRegistrations(
    db: D1Database,
): Promise<number> {
    let deleted = 0;

    for (let batch = 0; batch < MAX_PURGE_BATCHES; batch += 1) {
        const result = await db
            .prepare(
                `DELETE FROM demand_registrations
                 WHERE id IN (
                     SELECT registration.id
                     FROM demand_registrations registration
                     JOIN registration_campaigns campaign
                       ON campaign.id = registration.campaign_id
                     WHERE campaign.status = 'closed'
                       AND campaign.closed_at IS NOT NULL
                       AND julianday(campaign.closed_at)
                           + campaign.retention_days <= julianday('now')
                     ORDER BY registration.created_at, registration.id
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

    const remaining = await getEligibleRegistrationCount(db);
    if (remaining > 0) {
        throw new Error(
            `Registration retention purge reached its batch limit with ${remaining} eligible records remaining.`,
        );
    }
    return deleted;
}
