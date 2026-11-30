// lib/ai-hub/workflows/workflow-manager.ts

export type AIHubWorkflowStatus =
    | "draft"
    | "queued"
    | "running"
    | "paused"
    | "completed"
    | "failed"
    | "cancelled";

export type AIHubWorkflowStepStatus =
    | "pending"
    | "running"
    | "completed"
    | "failed"
    | "skipped";

export interface AIHubWorkflowStep {
    id: string;
    name: string;
    description?: string;
    status: AIHubWorkflowStepStatus;
    order: number;
    input?: Record<string, unknown>;
    output?: unknown;
    error?: string;
    startedAt?: string;
    completedAt?: string;
    metadata?: Record<string, unknown>;
}

export interface AIHubWorkflow {
    id: string;
    title: string;
    description?: string;
    status: AIHubWorkflowStatus;
    createdBy: string;
    steps: AIHubWorkflowStep[];
    currentStepId?: string;
    input?: Record<string, unknown>;
    output?: unknown;
    createdAt: string;
    updatedAt: string;
    startedAt?: string;
    completedAt?: string;
    error?: string;
    metadata?: Record<string, unknown>;
}

export interface AIHubWorkflowCreateRequest {
    title: string;
    description?: string;
    createdBy: string;
    steps?: Array<{
        name: string;
        description?: string;
        input?: Record<string, unknown>;
        metadata?: Record<string, unknown>;
    }>;
    input?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
}

export interface AIHubWorkflowUpdateRequest {
    title?: string;
    description?: string;
    status?: AIHubWorkflowStatus;
    currentStepId?: string;
    input?: Record<string, unknown>;
    output?: unknown;
    error?: string;
    metadata?: Record<string, unknown>;
}

const workflows = new Map<string, AIHubWorkflow>();

function generateId(): string {
    return `workflow_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function now(): string {
    return new Date().toISOString();
}

// Tạo quy trình mới
export function createWorkflow(
    request: AIHubWorkflowCreateRequest
): AIHubWorkflow {
    const timestamp = now();

    const steps: AIHubWorkflowStep[] = (request.steps ?? []).map(
        (step, index) => ({
            id: generateId(),
            name: step.name,
            description: step.description,
            status: "pending",
            order: index + 1,
            input: step.input,
            metadata: step.metadata,
        })
    );

    const workflow: AIHubWorkflow = {
        id: generateId(),
        title: request.title,
        description: request.description,
        status: "draft",
        createdBy: request.createdBy,
        steps,
        input: request.input,
        createdAt: timestamp,
        updatedAt: timestamp,
        metadata: request.metadata,
    };

    workflows.set(workflow.id, workflow);

    return workflow;
}

// Lấy quy trình theo ID
export function getWorkflow(
    workflowId: string
): AIHubWorkflow | undefined {
    return workflows.get(workflowId);
}

// Lấy toàn bộ quy trình
export function listWorkflows(): AIHubWorkflow[] {
    return Array.from(workflows.values());
}

// Lọc quy trình theo trạng thái
export function listWorkflowsByStatus(
    status: AIHubWorkflowStatus
): AIHubWorkflow[] {
    return listWorkflows().filter(
        (workflow) => workflow.status === status
    );
}

// Cập nhật thông tin quy trình
export function updateWorkflow(
    workflowId: string,
    request: AIHubWorkflowUpdateRequest
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow) return undefined;

    const updatedWorkflow: AIHubWorkflow = {
        ...workflow,
        ...request,
        metadata: request.metadata
            ? {
                ...workflow.metadata,
                ...request.metadata,
            }
            : workflow.metadata,
        updatedAt: now(),
    };

    workflows.set(workflowId, updatedWorkflow);

    return updatedWorkflow;
}

// Bắt đầu quy trình
export function startWorkflow(
    workflowId: string
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow) return undefined;

    if (
        workflow.status === "completed" ||
        workflow.status === "cancelled"
    ) {
        return workflow;
    }

    const timestamp = now();

    const updatedWorkflow: AIHubWorkflow = {
        ...workflow,
        status: "running",
        startedAt: workflow.startedAt ?? timestamp,
        updatedAt: timestamp,
    };

    workflows.set(workflowId, updatedWorkflow);

    return updatedWorkflow;
}

// Tạm dừng quy trình
export function pauseWorkflow(
    workflowId: string
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow || workflow.status !== "running") {
        return workflow;
    }

    return updateWorkflow(workflowId, {
        status: "paused",
    });
}

// Tiếp tục quy trình
export function resumeWorkflow(
    workflowId: string
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow || workflow.status !== "paused") {
        return workflow;
    }

    return updateWorkflow(workflowId, {
        status: "running",
    });
}

// Lấy một bước trong quy trình
export function getWorkflowStep(
    workflowId: string,
    stepId: string
): AIHubWorkflowStep | undefined {
    const workflow = workflows.get(workflowId);

    return workflow?.steps.find((step) => step.id === stepId);
}

// Cập nhật trạng thái bước
export function updateWorkflowStep(
    workflowId: string,
    stepId: string,
    updates: Partial<AIHubWorkflowStep>
): AIHubWorkflowStep | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow) return undefined;

    const stepIndex = workflow.steps.findIndex(
        (step) => step.id === stepId
    );

    if (stepIndex === -1) return undefined;

    const updatedSteps = [...workflow.steps];

    updatedSteps[stepIndex] = {
        ...updatedSteps[stepIndex],
        ...updates,
    };

    const updatedWorkflow: AIHubWorkflow = {
        ...workflow,
        steps: updatedSteps,
        updatedAt: now(),
    };

    workflows.set(workflowId, updatedWorkflow);

    return updatedSteps[stepIndex];
}

// Bắt đầu một bước
export function startWorkflowStep(
    workflowId: string,
    stepId: string
): AIHubWorkflowStep | undefined {
    const timestamp = now();

    const step = updateWorkflowStep(workflowId, stepId, {
        status: "running",
        startedAt: timestamp,
        completedAt: undefined,
        error: undefined,
    });

    if (!step) return undefined;

    updateWorkflow(workflowId, {
        status: "running",
        currentStepId: stepId,
    });

    return step;
}

// Hoàn thành một bước
export function completeWorkflowStep(
    workflowId: string,
    stepId: string,
    output?: unknown
): AIHubWorkflowStep | undefined {
    return updateWorkflowStep(workflowId, stepId, {
        status: "completed",
        output,
        completedAt: now(),
        error: undefined,
    });
}

// Đánh dấu bước thất bại
export function failWorkflowStep(
    workflowId: string,
    stepId: string,
    error: string
): AIHubWorkflowStep | undefined {
    return updateWorkflowStep(workflowId, stepId, {
        status: "failed",
        error,
        completedAt: now(),
    });
}

// Bỏ qua một bước
export function skipWorkflowStep(
    workflowId: string,
    stepId: string
): AIHubWorkflowStep | undefined {
    return updateWorkflowStep(workflowId, stepId, {
        status: "skipped",
        completedAt: now(),
    });
}

// Hoàn thành toàn bộ quy trình
export function completeWorkflow(
    workflowId: string,
    output?: unknown
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow) return undefined;

    const timestamp = now();

    const updatedWorkflow: AIHubWorkflow = {
        ...workflow,
        status: "completed",
        output,
        completedAt: timestamp,
        updatedAt: timestamp,
        currentStepId: undefined,
    };

    workflows.set(workflowId, updatedWorkflow);

    return updatedWorkflow;
}

// Đánh dấu quy trình thất bại
export function failWorkflow(
    workflowId: string,
    error: string
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow) return undefined;

    const timestamp = now();

    const updatedWorkflow: AIHubWorkflow = {
        ...workflow,
        status: "failed",
        error,
        completedAt: timestamp,
        updatedAt: timestamp,
    };

    workflows.set(workflowId, updatedWorkflow);

    return updatedWorkflow;
}

// Hủy quy trình
export function cancelWorkflow(
    workflowId: string
): AIHubWorkflow | undefined {
    const workflow = workflows.get(workflowId);

    if (!workflow) return undefined;

    const updatedWorkflow: AIHubWorkflow = {
        ...workflow,
        status: "cancelled",
        completedAt: now(),
        updatedAt: now(),
    };

    workflows.set(workflowId, updatedWorkflow);

    return updatedWorkflow;
}

// Xóa quy trình
export function deleteWorkflow(
    workflowId: string
): boolean {
    return workflows.delete(workflowId);
}

// Xóa toàn bộ quy trình trong bộ nhớ
export function clearWorkflows(): void {
    workflows.clear();
}

// Thống kê quy trình
export function getWorkflowStatistics() {
    const all = listWorkflows();

    return {
        total: all.length,
        draft: all.filter((w) => w.status === "draft").length,
        queued: all.filter((w) => w.status === "queued").length,
        running: all.filter((w) => w.status === "running").length,
        paused: all.filter((w) => w.status === "paused").length,
        completed: all.filter((w) => w.status === "completed").length,
        failed: all.filter((w) => w.status === "failed").length,
        cancelled: all.filter((w) => w.status === "cancelled").length,
    };
}