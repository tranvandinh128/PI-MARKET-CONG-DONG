
import vinextWorker from "vinext/server/fetch-handler";

import {
    purgeExpiredDemandRegistrations,
} from "../lib/registration/retention";

import {
    purgeExpiredSupportCases,
} from "../lib/support/retention";

import {
    purgeExpiredAIConversations,
} from "../lib/ai/retention";

import {
    refreshOkxMarketRateAutomatically,
    purgeOldAutomaticOkxSnapshots,
} from "../lib/pricing/okx-scheduled-refresh";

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
        controller: ScheduledController,
        env: WorkerEnvironment,
        context: WorkerExecutionContext,
    ): void {
        const tasks: Promise<unknown>[] = [];

        // Tự động kiểm tra và cập nhật giá PI-USDT mỗi phút.
        tasks.push(
            refreshOkxMarketRateAutomatically(env.YEUPI_DB)
                .then((result) => {
                    console.info(
                        "Automatic OKX market refresh completed.",
                        { result },
                    );
                })
                .catch((error: unknown) => {
                    // Không ghi giá giả hoặc dùng dữ liệu quá hạn.
                    // Giá công khai sẽ tự ẩn theo market_max_age_seconds.
                    console.error(
                        "Automatic OKX market refresh failed.",
                        error,
                    );
                }),
        );

        // Lịch chạy mỗi phút; chỉ phút 17 UTC mới dọn dữ liệu cũ.
        const scheduledMinute = new Date(
            controller.scheduledTime,
        ).getUTCMinutes();

        if (scheduledMinute === 17) {
            tasks.push(
                Promise.all([
                    purgeExpiredDemandRegistrations(env.YEUPI_DB),
                    purgeExpiredSupportCases(env.YEUPI_DB),
                    purgeExpiredAIConversations(env.YEUPI_DB),
                    purgeOldAutomaticOkxSnapshots(env.YEUPI_DB),
                ])
                    .then(([
                        registrationsDeleted,
                        supportCasesDeleted,
                        aiConversationsDeleted,
                        pricingSnapshotsDeleted,
                    ]) => {
                        console.info(
                            "Scheduled retention purge completed.",
                            {
                                registrationsDeleted,
                                supportCasesDeleted,
                                aiConversationsDeleted,
                                pricingSnapshotsDeleted,
                            },
                        );
                    })
                    .catch((error: unknown) => {
                        console.error(
                            "Scheduled retention purge failed.",
                            error,
                        );
                        throw error;
                    }),
            );
        }

        context.waitUntil(Promise.all(tasks));
    },
};