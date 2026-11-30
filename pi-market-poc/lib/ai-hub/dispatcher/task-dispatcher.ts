import type { AIHubTask, AIHubError } from "../types";
import { getTask, updateTask } from "../tasks/task-manager";
import { routeTask } from "../router/ai-router";

export interface AIHubDispatchResult {
    success: boolean;
    taskId: string;
    agentId?: string;
    providerId?: string;
    message: string;
    dispatchedAt: string;
}

function createDispatchError(
    code: string,
    message: string
): AIHubError {
    return {
        code,
        message,
        retryable: false,
    };
}

export async function dispatchTask(
    taskId: string
): Promise<AIHubDispatchResult> {
    const task = getTask(taskId);

    if (!task) {
        return {
            success: false,
            taskId,
            message: "Task not found.",
            dispatchedAt: new Date().toISOString(),
        };
    }

    const route = routeTask({
        taskType: task.type,
    });

    if (!route) {
        const error = createDispatchError(
            "ROUTE_NOT_FOUND",
            "No suitable agent or provider found."
        );

        updateTask(taskId, {
            status: "failed",
            error,
        });

        return {
            success: false,
            taskId,
            message: error.message,
            dispatchedAt: new Date().toISOString(),
        };
    }

    updateTask(taskId, {
        status: "assigned",
        assignedAgentId: route.agent?.id,
        assignedProviderId: route.provider?.id,
    });

    return {
        success: true,
        taskId,
        agentId: route.agent?.id,
        providerId: route.provider?.id,
        message: "Task successfully assigned.",
        dispatchedAt: new Date().toISOString(),
    };
}

export function getDispatchTask(
    taskId: string
): AIHubTask | undefined {
    return getTask(taskId);
}