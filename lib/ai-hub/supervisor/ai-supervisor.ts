import type {
    AIHubTask,
    AIHubAgent,
    AIHubProvider,
    AIHubHealthStatus,
    AIHubLog,
} from "../types";

import { listTasks } from "../tasks/task-manager";
import { listAgents } from "../agents/agent-registry";
import { listProviders } from "../providers/provider-registry";

export interface AIHubSupervisorReport {
    checkedAt: string;
    totalTasks: number;
    pendingTasks: number;
    assignedTasks: number;
    runningTasks: number;
    failedTasks: number;
    completedTasks: number;
    unavailableAgents: number;
    unavailableProviders: number;
    issues: string[];
    health: AIHubHealthStatus;
}

function checkTask(task: AIHubTask, issues: string[]): void {
    if (task.status === "assigned" && !task.assignedAgentId && !task.assignedProviderId) {
        issues.push(`Task ${task.id} is assigned but has no agent or provider.`);
    }

    if (task.status === "running" && !task.startedAt) {
        issues.push(`Task ${task.id} is running without a startedAt timestamp.`);
    }

    if (task.status === "failed" && !task.error) {
        issues.push(`Task ${task.id} failed without an error record.`);
    }
}

function checkAgent(agent: AIHubAgent, issues: string[]): void {
    if (agent.enabled && agent.status === "error") {
        issues.push(`Agent ${agent.id} is enabled but has an error status.`);
    }

    if (agent.enabled && agent.status === "offline") {
        issues.push(`Agent ${agent.id} is enabled but offline.`);
    }
}

function checkProvider(provider: AIHubProvider, issues: string[]): void {
    if (provider.enabled && provider.status === "error") {
        issues.push(`Provider ${provider.id} is enabled but has an error status.`);
    }

    if (provider.enabled && provider.status === "unavailable") {
        issues.push(`Provider ${provider.id} is enabled but unavailable.`);
    }

    if (provider.enabled && provider.status === "unconfigured") {
        issues.push(`Provider ${provider.id} is enabled but unconfigured.`);
    }
}

export function generateSupervisorReport(): AIHubSupervisorReport {
    const tasks = listTasks();
    const agents = listAgents();
    const providers = listProviders();

    const issues: string[] = [];

    tasks.forEach((task) => checkTask(task, issues));
    agents.forEach((agent) => checkAgent(agent, issues));
    providers.forEach((provider) => checkProvider(provider, issues));

    const pendingTasks = tasks.filter(
        (task) => task.status === "pending" || task.status === "queued"
    ).length;

    const assignedTasks = tasks.filter(
        (task) => task.status === "assigned"
    ).length;

    const runningTasks = tasks.filter(
        (task) => task.status === "running"
    ).length;

    const failedTasks = tasks.filter(
        (task) => task.status === "failed"
    ).length;

    const completedTasks = tasks.filter(
        (task) => task.status === "completed"
    ).length;

    const unavailableAgents = agents.filter(
        (agent) =>
            agent.status === "offline" ||
            agent.status === "error" ||
            agent.status === "disabled"
    ).length;

    const unavailableProviders = providers.filter(
        (provider) =>
            provider.status === "unavailable" ||
            provider.status === "error" ||
            provider.status === "disabled" ||
            provider.status === "unconfigured"
    ).length;

    let healthStatus: AIHubHealthStatus["status"] = "healthy";

    if (issues.length > 0 || failedTasks > 0) {
        healthStatus = "degraded";
    }

    if (
        agents.length === 0 &&
        providers.length === 0
    ) {
        healthStatus = "unavailable";
    }

    const health: AIHubHealthStatus = {
        status: healthStatus,
        checkedAt: new Date().toISOString(),
        components: [
            {
                name: "Tasks",
                status: failedTasks > 0 ? "degraded" : "healthy",
                message: `${tasks.length} tasks registered.`,
            },
            {
                name: "Agents",
                status: unavailableAgents > 0 ? "degraded" : "healthy",
                message: `${agents.length} agents registered.`,
            },
            {
                name: "Providers",
                status: unavailableProviders > 0 ? "degraded" : "healthy",
                message: `${providers.length} providers registered.`,
            },
        ],
    };

    return {
        checkedAt: new Date().toISOString(),
        totalTasks: tasks.length,
        pendingTasks,
        assignedTasks,
        runningTasks,
        failedTasks,
        completedTasks,
        unavailableAgents,
        unavailableProviders,
        issues,
        health,
    };
}

export function getSupervisorHealth(): AIHubHealthStatus {
    return generateSupervisorReport().health;
}

export function getSupervisorIssues(): string[] {
    return generateSupervisorReport().issues;
}

export function createSupervisorLog(
    report: AIHubSupervisorReport
): AIHubLog {
    return {
        id: `supervisor-${Date.now()}`,
        level: report.issues.length > 0 ? "warning" : "info",
        event: "supervisor_report",
        message: `Supervisor checked ${report.totalTasks} tasks and detected ${report.issues.length} issues.`,
        timestamp: report.checkedAt,
        metadata: {
            health: report.health.status,
            totalTasks: report.totalTasks,
            failedTasks: report.failedTasks,
            unavailableAgents: report.unavailableAgents,
            unavailableProviders: report.unavailableProviders,
            issues: report.issues,
        },
    };
}