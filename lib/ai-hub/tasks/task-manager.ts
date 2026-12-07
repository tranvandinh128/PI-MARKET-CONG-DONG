import type {
  AIHubTask,
  AIHubTaskType,
  AIHubTaskCreateRequest,
  AIHubTaskStatus,
  AIHubTaskUpdateRequest,
} from "../types";

const tasks = new Map<string, AIHubTask>();
const MAX_AI_HUB_TASK_RETRIES = 3;
const TASK_TYPES: readonly AIHubTaskType[] = [
  "general",
  "research",
  "analysis",
  "coding",
  "review",
  "writing",
  "data_processing",
  "customer_support",
  "commerce",
  "security",
  "workflow",
  "custom",
];

function createId(): string {
  return `aihub_${crypto.randomUUID()}`;
}

function now(): string {
  return new Date().toISOString();
}

function validateCreateRequest(
  request: AIHubTaskCreateRequest,
): void {
  if (
    !request ||
    typeof request.title !== "string" ||
    request.title.trim().length === 0 ||
    typeof request.description !== "string" ||
    request.description.trim().length === 0 ||
    !TASK_TYPES.includes(request.type) ||
    !request.createdBy ||
    typeof request.createdBy.id !== "string" ||
    request.createdBy.id.trim().length === 0 ||
    !["user", "admin", "system", "agent"].includes(
      request.createdBy.type,
    )
  ) {
    throw new TypeError("Invalid AI Hub task request.");
  }

  if (
    request.maxRetries !== undefined &&
    (!Number.isSafeInteger(request.maxRetries) ||
      request.maxRetries < 0 ||
      request.maxRetries > MAX_AI_HUB_TASK_RETRIES)
  ) {
    throw new RangeError(
      `AI Hub task retries must be between 0 and ${MAX_AI_HUB_TASK_RETRIES}.`,
    );
  }

  if (
    request.requiredCapabilities !== undefined &&
    (!Array.isArray(request.requiredCapabilities) ||
      !request.requiredCapabilities.every(
        (capability) =>
          typeof capability === "string" &&
          capability.trim().length > 0,
      ))
  ) {
    throw new TypeError("Invalid AI Hub task capabilities.");
  }
}

export function createTask(
  request: AIHubTaskCreateRequest,
): AIHubTask {
  validateCreateRequest(request);
  const timestamp = now();

  const task: AIHubTask = {
    ...request,
    id: createId(),
    status: "pending" as AIHubTaskStatus,
    priority: request.priority ?? "normal",
    requiredCapabilities: request.requiredCapabilities?.slice() ?? [],
    input: request.input ?? {},
    executionMode: request.executionMode ?? "manual",
    fallbackPolicy: request.fallbackPolicy ?? "none",
    requiresApproval: request.requiresApproval ?? true,
    approvalStatus: request.requiresApproval === false ? undefined : "pending",
    retryCount: 0,
    maxRetries: request.maxRetries ?? 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  tasks.set(task.id, task);
  return task;
}

export function getTask(id: string): AIHubTask | undefined {
  return tasks.get(id);
}

export function listTasks(): AIHubTask[] {
  return Array.from(tasks.values()).sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt),
  );
}

export function updateTask(
  id: string,
  updates: AIHubTaskUpdateRequest,
): AIHubTask | undefined {
  const existing = tasks.get(id);
  if (!existing) return undefined;

  if (
    updates.retryCount !== undefined &&
    (!Number.isSafeInteger(updates.retryCount) ||
      updates.retryCount < existing.retryCount ||
      updates.retryCount > existing.maxRetries)
  ) {
    throw new RangeError("AI Hub task retry count is invalid.");
  }

  const updated: AIHubTask = {
    ...existing,
    ...updates,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: now(),
  };

  tasks.set(id, updated);
  return updated;
}

export function setTaskStatus(
  id: string,
  status: AIHubTaskStatus,
): AIHubTask | undefined {
  return updateTask(id, { status });
}

export function completeTask(
  id: string,
  output: AIHubTask["output"],
): AIHubTask | undefined {
  return updateTask(
    id,
    {
      status: "completed",
      output,
    },
  );
}

export function failTask(
  id: string,
  error: AIHubTask["error"],
): AIHubTask | undefined {
  return updateTask(
    id,
    {
      status: "failed",
      error,
    },
  );
}

export function deleteTask(id: string): boolean {
  return tasks.delete(id);
}

export function clearTasks(): void {
  tasks.clear();
}
