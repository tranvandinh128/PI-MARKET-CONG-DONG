/**
 * PI MARKET COMMUNITY - AI HUB
 * Shared type definitions
 * Version: 1.0.0
 *
 * This module defines the common data contracts for AI Hub.
 * It does not connect to any AI provider or external service.
 */

export type AIHubTaskStatus =
  | "pending"
  | "queued"
  | "assigned"
  | "running"
  | "review"
  | "blocked"
  | "completed"
  | "failed"
  | "cancelled";

export type AIHubAgentStatus =
  | "available"
  | "busy"
  | "offline"
  | "disabled"
  | "error";

export type AIHubProviderStatus =
  | "available"
  | "unavailable"
  | "disabled"
  | "error"
  | "unconfigured";

export type AIHubWorkflowStatus =
  | "pending"
  | "running"
  | "paused"
  | "review"
  | "completed"
  | "failed"
  | "cancelled";

export type AIHubStepStatus =
  | "pending"
  | "assigned"
  | "running"
  | "completed"
  | "failed"
  | "skipped"
  | "blocked";

export type AIHubApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "expired"
  | "cancelled";

export type AIHubPriority =
  | "low"
  | "normal"
  | "high"
  | "urgent";

export type AIHubTaskType =
  | "general"
  | "research"
  | "analysis"
  | "coding"
  | "review"
  | "writing"
  | "data_processing"
  | "customer_support"
  | "commerce"
  | "security"
  | "workflow"
  | "custom";

export type AIHubActorType =
  | "user"
  | "admin"
  | "system"
  | "agent";

export type AIHubPermissionLevel =
  | "read"
  | "write"
  | "execute"
  | "approve"
  | "admin";

export type AIHubExecutionMode =
  | "single_agent"
  | "multi_agent"
  | "workflow"
  | "manual";

export type AIHubFallbackPolicy =
  | "none"
  | "retry"
  | "switch_agent"
  | "switch_provider"
  | "retry_then_switch";

export interface AIHubActor {
  id: string;
  type: AIHubActorType;
  displayName?: string;
}

export interface AIHubTaskInput {
  text?: string;
  data?: Record<string, unknown>;
  attachments?: AIHubAttachment[];
  context?: Record<string, unknown>;
}

export interface AIHubTaskOutput {
  text?: string;
  data?: Record<string, unknown>;
  attachments?: AIHubAttachment[];
  summary?: string;
}

export interface AIHubAttachment {
  id?: string;
  name: string;
  type: string;
  url?: string;
  size?: number;
  metadata?: Record<string, unknown>;
}

export interface AIHubTask {
  id: string;
  title: string;
  description: string;
  type: AIHubTaskType;
  status: AIHubTaskStatus;
  priority: AIHubPriority;

  createdBy: AIHubActor;
  assignedAgentId?: string;
  assignedProviderId?: string;
  requiredCapabilities?: string[];
  preferredAgentId?: string;
  preferredProviderId?: string;

  input: AIHubTaskInput;
  output?: AIHubTaskOutput;

  executionMode: AIHubExecutionMode;
  fallbackPolicy: AIHubFallbackPolicy;

  workflowId?: string;
  parentTaskId?: string;

  requiresApproval: boolean;
  approvalStatus?: AIHubApprovalStatus;

  retryCount: number;
  maxRetries: number;

  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;

  error?: AIHubError;
  metadata?: Record<string, unknown>;
}

export interface AIHubAgent {
  id: string;
  name: string;
  description: string;

  providerId?: string;
  externalAgentId?: string;

  status: AIHubAgentStatus;
  enabled: boolean;

  capabilities: string[];
  permissions: AIHubPermissionLevel[];

  supportedTaskTypes: AIHubTaskType[];

  priority: number;
  maxConcurrentTasks?: number;

  metadata?: Record<string, unknown>;

  createdAt: string;
  updatedAt: string;
}

export interface AIHubProvider {
  id: string;
  name: string;
  description?: string;

  type:
    | "api"
    | "platform"
    | "local"
    | "custom"
    | "external_agent";

  status: AIHubProviderStatus;
  enabled: boolean;

  supportedCapabilities: string[];
  supportedTaskTypes: AIHubTaskType[];

  baseUrl?: string;
  model?: string;

  priority: number;

  metadata?: Record<string, unknown>;

  createdAt: string;
  updatedAt: string;
}

export interface AIHubCapability {
  id: string;
  name: string;
  description: string;

  category:
    | "research"
    | "coding"
    | "analysis"
    | "writing"
    | "automation"
    | "data"
    | "commerce"
    | "security"
    | "other";

  supportedTaskTypes: AIHubTaskType[];

  requirements?: string[];
  enabled: boolean;

  metadata?: Record<string, unknown>;

  createdAt: string;
  updatedAt: string;
}

export interface AIHubAgentCapability {
  agentId: string;
  capabilityId: string;

  proficiency?: number;
  enabled: boolean;

  metadata?: Record<string, unknown>;
}

export interface AIHubTaskAssignment {
  id: string;
  taskId: string;
  agentId: string;
  providerId?: string;

  status: AIHubStepStatus;

  assignedAt: string;
  startedAt?: string;
  completedAt?: string;

  attempt: number;

  result?: AIHubTaskOutput;
  error?: AIHubError;

  metadata?: Record<string, unknown>;
}

export interface AIHubWorkflow {
  id: string;
  name: string;
  description?: string;

  status: AIHubWorkflowStatus;
  enabled: boolean;

  steps: AIHubWorkflowStepDefinition[];

  createdAt: string;
  updatedAt: string;

  metadata?: Record<string, unknown>;
}

export interface AIHubWorkflowStepDefinition {
  id: string;
  name: string;
  description?: string;

  taskType: AIHubTaskType;

  capabilityIds?: string[];
  agentId?: string;

  dependsOn?: string[];

  requiresApproval?: boolean;

  inputMapping?: Record<string, unknown>;
  outputMapping?: Record<string, unknown>;

  metadata?: Record<string, unknown>;
}

export interface AIHubWorkflowRun {
  id: string;
  workflowId: string;
  parentTaskId?: string;

  status: AIHubWorkflowStatus;

  currentStepId?: string;

  startedAt?: string;
  completedAt?: string;

  stepRuns: AIHubWorkflowStepRun[];

  error?: AIHubError;

  metadata?: Record<string, unknown>;
}

export interface AIHubWorkflowStepRun {
  id: string;
  workflowRunId: string;
  stepDefinitionId: string;

  status: AIHubStepStatus;

  taskId?: string;
  agentId?: string;

  startedAt?: string;
  completedAt?: string;

  output?: AIHubTaskOutput;
  error?: AIHubError;

  metadata?: Record<string, unknown>;
}

export interface AIHubApproval {
  id: string;
  taskId: string;

  requestedBy: AIHubActor;

  status: AIHubApprovalStatus;

  reason: string;
  actionDescription?: string;

  approvedBy?: AIHubActor;

  createdAt: string;
  updatedAt: string;

  expiresAt?: string;
  resolvedAt?: string;

  metadata?: Record<string, unknown>;
}

export interface AIHubUsageRecord {
  id: string;

  taskId?: string;
  agentId?: string;
  providerId?: string;

  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;

  estimatedCost?: number;
  currency?: string;

  durationMs?: number;

  recordedAt: string;

  metadata?: Record<string, unknown>;
}

export interface AIHubLog {
  id: string;

  taskId?: string;
  workflowRunId?: string;
  agentId?: string;
  providerId?: string;

  level:
    | "debug"
    | "info"
    | "warning"
    | "error";

  event: string;
  message: string;

  actor?: AIHubActor;

  timestamp: string;

  metadata?: Record<string, unknown>;
}

export interface AIHubError {
  code: string;
  message: string;

  retryable: boolean;

  details?: Record<string, unknown>;
}

export interface AIHubRoutingRequest {
  taskId?: string;

  taskType: AIHubTaskType;

  requiredCapabilities: string[];

  preferredAgentId?: string;
  preferredProviderId?: string;

  excludedAgentIds?: string[];
  excludedProviderIds?: string[];

  priority: AIHubPriority;

  executionMode: AIHubExecutionMode;

  fallbackPolicy: AIHubFallbackPolicy;

  context?: Record<string, unknown>;
}

export interface AIHubRoutingResult {
  selectedAgentId?: string;
  selectedProviderId?: string;

  alternatives?: Array<{
    agentId: string;
    providerId?: string;
    score?: number;
    reason?: string;
  }>;

  reason: string;

  requiresApproval: boolean;
}

export interface AIHubTaskCreateRequest {
  title: string;
  description: string;

  type: AIHubTaskType;
  createdBy: AIHubActor;
  priority?: AIHubPriority;

  input?: AIHubTaskInput;

  requiredCapabilities?: string[];

  preferredAgentId?: string;
  preferredProviderId?: string;

  executionMode?: AIHubExecutionMode;
  fallbackPolicy?: AIHubFallbackPolicy;

  requiresApproval?: boolean;

  maxRetries?: number;

  metadata?: Record<string, unknown>;
}

export interface AIHubTaskUpdateRequest {
  status?: AIHubTaskStatus;

  assignedAgentId?: string;
  assignedProviderId?: string;
  retryCount?: number;

  output?: AIHubTaskOutput;

  approvalStatus?: AIHubApprovalStatus;

  error?: AIHubError;

  metadata?: Record<string, unknown>;
}

export interface AIHubHealthStatus {
  status:
    | "healthy"
    | "degraded"
    | "unavailable";

  checkedAt: string;

  components: Array<{
    name: string;
    status: "healthy" | "degraded" | "unavailable";
    message?: string;
  }>;
}
