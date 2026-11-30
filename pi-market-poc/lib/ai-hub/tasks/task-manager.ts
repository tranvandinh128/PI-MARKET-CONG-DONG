import type {
  AIHubTask,
  AIHubTaskCreateRequest,
  AIHubTaskStatus,
  AIHubTaskUpdateRequest,
} from "../types";

const tasks = new Map<string, AIHubTask>();

function createId(): string {
  return `aihub_${crypto.randomUUID()}`;
}

function now(): string {
  return new Date().toISOString();
}

export function createTask(
  request: AIHubTaskCreateRequest,
): AIHubTask {
  const timestamp = now();

  const task = {
    ...request,
    id: createId(),
    status: "pending" as AIHubTaskStatus,
    createdAt: timestamp,
    updatedAt: timestamp,
  } as AIHubTask;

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

  const updated = {
    ...existing,
    ...updates,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: now(),
  } as AIHubTask;

  tasks.set(id, updated);
  return updated;
}

export function setTaskStatus(
  id: string,
  status: AIHubTaskStatus,
): AIHubTask | undefined {
  return updateTask(id, { status } as AIHubTaskUpdateRequest);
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
    } as AIHubTaskUpdateRequest,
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
    } as AIHubTaskUpdateRequest,
  );
}

export function deleteTask(id: string): boolean {
  return tasks.delete(id);
}

export function clearTasks(): void {
  tasks.clear();
}
