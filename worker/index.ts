
import vinextWorker from "vinext/server/fetch-handler";
import { purgeExpiredDemandRegistrations } from "../lib/registration/retention";
import { purgeExpiredSupportCases } from "../lib/support/retention";
import { purgeExpiredAIConversations } from "../lib/ai/retention";

interface WorkerEnvironment {
    YEUPI_DB: D1Database;
}

interface WorkerExecutionContext {
    waitUntil(promise: Promise<unknown>): void;
}

interface ScheduledController {
    cron: string;
    scheduledTime: number;
}

const applicationWorker = vinextWorker as {
    fetch: (
        request: Request,
        env: WorkerEnvironment,
        context: WorkerExecutionContext,
    ) => Promise<Response>;
};

export default {
    fetch(
        request: Request,
        env: WorkerEnvironment,
        context: WorkerExecutionContext,
    ): Promise<Response> {
        return applicationWorker.fetch(request, env, context);
    },

    scheduled(
        _controller: ScheduledController,
        env: WorkerEnvironment,
        context: WorkerExecutionContext,
    ): void {
        const purge = Promise.all([
            purgeExpiredDemandRegistrations(env.YEUPI_DB),
            purgeExpiredSupportCases(env.YEUPI_DB),
            purgeExpiredAIConversations(env.YEUPI_DB),
        ]).then(
            ([
                registrationsDeleted,
                supportCasesDeleted,
                aiConversationsDeleted,
            ]) => {
                console.info(
                    "Scheduled retention purge completed.",
                    {
                        registrationsDeleted,
                        supportCasesDeleted,
                        aiConversationsDeleted,
                    },
                );
            },
            (error: unknown) => {
                console.error(
                    "Scheduled retention purge failed:",
                    error,
                );
                throw error;
            },
        );

        context.waitUntil(purge);
    },
};
