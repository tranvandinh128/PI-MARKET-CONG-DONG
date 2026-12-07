import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (
            specifier.startsWith(".") &&
            !specifier.endsWith(".ts") &&
            context.parentURL?.includes("ai-hub")
        ) {
            return nextResolve(
                new URL(`${specifier}.ts`, context.parentURL).href,
                context,
            );
        }

        return nextResolve(specifier, context);
    },
});

const { registerAgent } = await import(
    "../lib/ai-hub/agents/agent-registry.ts"
);
const { registerCapability } = await import(
    "../lib/ai-hub/capabilities/capability-registry.ts"
);
const { dispatchTask } = await import(
    "../lib/ai-hub/dispatcher/task-dispatcher.ts"
);
const {
    markTaskForRecovery,
    recordRecoveryFailure,
} = await import("../lib/ai-hub/recovery/task-recovery.ts");
const { registerProvider } = await import(
    "../lib/ai-hub/providers/provider-registry.ts"
);
const { createTask, getTask, setTaskStatus } = await import(
    "../lib/ai-hub/tasks/task-manager.ts"
);

function createTestTask(request) {
    return createTask({
        createdBy: {
            id: `test-user-${randomUUID()}`,
            type: "user",
        },
        ...request,
    });
}

function registerRouteFixtures() {
    const suffix = randomUUID();
    const capabilityId = `product-draft-${suffix}`;
    const preferredAgentId = `seller-agent-${suffix}`;
    const fallbackAgentId = `fallback-agent-${suffix}`;
    const preferredProviderId = `mock-provider-${suffix}`;
    const fallbackProviderId = `fallback-provider-${suffix}`;
    const timestamp = new Date().toISOString();

    registerCapability({
        id: capabilityId,
        name: "Product draft",
        description: "Creates product listing drafts.",
        category: "commerce",
        supportedTaskTypes: ["commerce"],
        enabled: true,
        createdAt: timestamp,
        updatedAt: timestamp,
    });

    registerProvider({
        id: preferredProviderId,
        name: "Mock provider",
        type: "local",
        status: "available",
        enabled: true,
        supportedCapabilities: [capabilityId],
        supportedTaskTypes: ["commerce"],
        priority: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
    });
    registerProvider({
        id: fallbackProviderId,
        name: "Fallback mock provider",
        type: "local",
        status: "available",
        enabled: true,
        supportedCapabilities: [capabilityId],
        supportedTaskTypes: ["commerce"],
        priority: 100,
        createdAt: timestamp,
        updatedAt: timestamp,
    });

    registerAgent({
        id: preferredAgentId,
        name: "Seller draft agent",
        description: "Creates seller listing drafts.",
        providerId: preferredProviderId,
        status: "available",
        enabled: true,
        capabilities: [capabilityId],
        permissions: ["read"],
        supportedTaskTypes: ["commerce"],
        priority: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
    });
    registerAgent({
        id: fallbackAgentId,
        name: "Fallback agent",
        description: "Fallback test agent.",
        providerId: fallbackProviderId,
        status: "available",
        enabled: true,
        capabilities: [capabilityId],
        permissions: ["read"],
        supportedTaskTypes: ["commerce"],
        priority: 100,
        createdAt: timestamp,
        updatedAt: timestamp,
    });

    return {
        capabilityId,
        preferredAgentId,
        preferredProviderId,
    };
}

test("AI Hub tasks use safe defaults and reject excessive retries", () => {
    const task = createTestTask({
        title: "Draft product listing",
        description: "Create a draft for seller review.",
        type: "commerce",
    });

    assert.equal(task.status, "pending");
    assert.equal(task.priority, "normal");
    assert.equal(task.executionMode, "manual");
    assert.equal(task.fallbackPolicy, "none");
    assert.equal(task.requiresApproval, true);
    assert.equal(task.approvalStatus, "pending");
    assert.equal(task.retryCount, 0);
    assert.equal(task.maxRetries, 0);
    assert.deepEqual(task.requiredCapabilities, []);

    assert.throws(
        () =>
            createTestTask({
                title: "Invalid retry request",
                description: "Retry count exceeds the configured bound.",
                type: "commerce",
                maxRetries: 4,
            }),
        RangeError,
    );
    assert.throws(
        () =>
            createTestTask({
                title: "Invalid capability request",
                description: "Capability identifiers must be valid.",
                type: "commerce",
                requiredCapabilities: [""],
            }),
        TypeError,
    );
});

test("dispatcher honors required capabilities and preferred mock route", async () => {
    const fixtures = registerRouteFixtures();
    const task = createTestTask({
        title: "Draft product listing",
        description: "Create a draft for seller review.",
        type: "commerce",
        requiredCapabilities: [fixtures.capabilityId],
        preferredAgentId: fixtures.preferredAgentId,
        preferredProviderId: fixtures.preferredProviderId,
        requiresApproval: false,
    });

    const result = await dispatchTask(task.id);

    assert.equal(result.success, true);
    assert.equal(result.agentId, fixtures.preferredAgentId);
    assert.equal(result.providerId, fixtures.preferredProviderId);
    assert.equal(getTask(task.id)?.status, "assigned");

    const noRouteTask = createTestTask({
        title: "Unsupported task",
        description: "The requested capability is not registered.",
        type: "commerce",
        requiredCapabilities: [`unknown-${randomUUID()}`],
        requiresApproval: false,
    });

    const noRoute = await dispatchTask(noRouteTask.id);
    assert.equal(noRoute.success, false);
    assert.equal(getTask(noRouteTask.id)?.status, "failed");
});

test("AI Hub does not dispatch a task before required human approval", async () => {
    const fixtures = registerRouteFixtures();
    const task = createTestTask({
        title: "Admin content draft",
        description: "Prepare content for authorized review.",
        type: "commerce",
        requiredCapabilities: [fixtures.capabilityId],
        preferredAgentId: fixtures.preferredAgentId,
        preferredProviderId: fixtures.preferredProviderId,
    });

    const result = await dispatchTask(task.id);

    assert.equal(result.success, false);
    assert.match(result.message, /human approval/i);
    assert.equal(getTask(task.id)?.status, "review");
    assert.equal(getTask(task.id)?.approvalStatus, "pending");
    assert.equal(getTask(task.id)?.assignedAgentId, undefined);
});

test("AI Hub recovery increments and enforces the retry bound", () => {
    const task = createTestTask({
        title: "Bounded recovery task",
        description: "Only two recovery attempts are allowed.",
        type: "general",
        fallbackPolicy: "retry",
        maxRetries: 2,
    });

    setTaskStatus(task.id, "failed");

    const firstAttempt = markTaskForRecovery(task.id);
    assert.equal(firstAttempt?.eligible, true);
    assert.equal(getTask(task.id)?.retryCount, 1);

    const afterFirstFailure = recordRecoveryFailure(task.id, {
        code: "MOCK_FAILURE",
        message: "Mock provider unavailable.",
        retryable: true,
    });
    assert.equal(afterFirstFailure?.eligible, true);
    assert.equal(afterFirstFailure?.retryCount, 1);

    const secondAttempt = markTaskForRecovery(task.id);
    assert.equal(secondAttempt?.eligible, true);
    assert.equal(getTask(task.id)?.retryCount, 2);

    const afterSecondFailure = recordRecoveryFailure(task.id, {
        code: "MOCK_FAILURE",
        message: "Mock provider unavailable.",
        retryable: true,
    });
    assert.equal(afterSecondFailure?.eligible, false);
    assert.equal(afterSecondFailure?.action, "stop");
});
