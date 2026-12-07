import type {
    AIHubTask,
    AIHubFallbackPolicy,
    AIHubError,
} from "../types";

import { getTask, updateTask } from "../tasks/task-manager";

export type AIHubRecoveryAction =
    | "retry"
    | "switch_agent"
    | "switch_provider"
    | "retry_then_switch"
    | "stop"
    | "manual_review";

export interface AIHubRecoveryDecision {
    taskId: string;
    eligible: boolean;
    action: AIHubRecoveryAction;
    reason: string;
    retryCount: number;
    maxRetries: number;
    decidedAt: string;
}

function determineAction(
    policy: AIHubFallbackPolicy
): AIHubRecoveryAction {
    switch (policy) {
        case "retry":
            return "retry";

        case "switch_agent":
            return "switch_agent";

        case "switch_provider":
            return "switch_provider";

        case "retry_then_switch":
            return "retry_then_switch";

        case "none":
        default:
            return "stop";
    }
}

export function evaluateRecovery(
    task: AIHubTask
): AIHubRecoveryDecision {
    const action = determineAction(task.fallbackPolicy);

    if (
        !Number.isSafeInteger(task.retryCount) ||
        task.retryCount < 0 ||
        !Number.isSafeInteger(task.maxRetries) ||
        task.maxRetries < 0 ||
        task.retryCount > task.maxRetries
    ) {
        return {
            taskId: task.id,
            eligible: false,
            action: "stop",
            reason: "Task retry limits are invalid.",
            retryCount: task.retryCount,
            maxRetries: task.maxRetries,
            decidedAt: new Date().toISOString(),
        };
    }

    if (task.status !== "failed") {
        return {
            taskId: task.id,
            eligible: false,
            action: "manual_review",
            reason: "Task is not in failed status.",
            retryCount: task.retryCount,
            maxRetries: task.maxRetries,
            decidedAt: new Date().toISOString(),
        };
    }

    if (task.retryCount >= task.maxRetries) {
        return {
            taskId: task.id,
            eligible: false,
            action: "stop",
            reason: "Maximum retry limit has been reached.",
            retryCount: task.retryCount,
            maxRetries: task.maxRetries,
            decidedAt: new Date().toISOString(),
        };
    }

    if (action === "stop") {
        return {
            taskId: task.id,
            eligible: false,
            action: "stop",
            reason: "Task fallback policy does not allow recovery.",
            retryCount: task.retryCount,
            maxRetries: task.maxRetries,
            decidedAt: new Date().toISOString(),
        };
    }

    return {
        taskId: task.id,
        eligible: true,
        action,
        reason: "Task is eligible for a recovery strategy.",
        retryCount: task.retryCount,
        maxRetries: task.maxRetries,
        decidedAt: new Date().toISOString(),
    };
}

export function evaluateTaskRecovery(
    taskId: string
): AIHubRecoveryDecision | undefined {
    const task = getTask(taskId);

    if (!task) return undefined;

    return evaluateRecovery(task);
}

export function markTaskForRecovery(
    taskId: string
): AIHubRecoveryDecision | undefined {
    const task = getTask(taskId);

    if (!task) return undefined;

    const decision = evaluateRecovery(task);

    if (!decision.eligible) {
        return decision;
    }

    updateTask(taskId, {
        status: "queued",
        retryCount: task.retryCount + 1,
        metadata: {
            ...task.metadata,
            recoveryDecision: decision,
            recoveryRequestedAt: decision.decidedAt,
        },
    });

    return decision;
}

export function recordRecoveryFailure(
    taskId: string,
    error: AIHubError
): AIHubRecoveryDecision | undefined {
    const task = getTask(taskId);

    if (!task) return undefined;

    updateTask(taskId, {
        status: "failed",
        error,
        metadata: {
            ...task.metadata,
            lastRecoveryError: error,
            recoveryFailureRecordedAt: new Date().toISOString(),
        },
    });

    const updatedTask = getTask(taskId);

    if (!updatedTask) return undefined;

    return evaluateRecovery(updatedTask);
}