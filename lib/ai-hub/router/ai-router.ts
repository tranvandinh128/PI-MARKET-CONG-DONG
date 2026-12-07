import type {
    AIHubAgent,
    AIHubProvider,
    AIHubCapability,
    AIHubTaskType,
} from "../types";

import { listAgents } from "../agents/agent-registry";
import { listProviders } from "../providers/provider-registry";
import { listCapabilities } from "../capabilities/capability-registry";

export interface AIHubRouteRequest {
    taskType: AIHubTaskType;
    requiredCapabilities?: string[];
    preferredAgentId?: string;
    preferredProviderId?: string;
}

export interface AIHubRouteResult {
    agent?: AIHubAgent;
    provider?: AIHubProvider;
    capabilities: AIHubCapability[];
    score: number;
    reason: string;
}

function isAgentEligible(
    agent: AIHubAgent,
    request: AIHubRouteRequest
): boolean {
    if (!agent.enabled || agent.status !== "available") {
        return false;
    }

    if (!agent.supportedTaskTypes.includes(request.taskType)) {
        return false;
    }

    if (
        request.requiredCapabilities?.length &&
        !request.requiredCapabilities.every((capability) =>
            agent.capabilities.includes(capability)
        )
    ) {
        return false;
    }

    return true;
}

function isProviderEligible(
    provider: AIHubProvider,
    request: AIHubRouteRequest
): boolean {
    if (!provider.enabled || provider.status !== "available") {
        return false;
    }

    if (!provider.supportedTaskTypes.includes(request.taskType)) {
        return false;
    }

    if (
        request.requiredCapabilities?.length &&
        !request.requiredCapabilities.every((capability) =>
            provider.supportedCapabilities.includes(capability)
        )
    ) {
        return false;
    }

    return true;
}

function calculateAgentScore(
    agent: AIHubAgent,
    request: AIHubRouteRequest
): number {
    let score = agent.priority;

    if (request.preferredAgentId === agent.id) {
        score += 1000;
    }

    if (request.requiredCapabilities?.length) {
        score += request.requiredCapabilities.length * 10;
    }

    return score;
}

function calculateProviderScore(
    provider: AIHubProvider,
    request: AIHubRouteRequest
): number {
    let score = provider.priority;

    if (request.preferredProviderId === provider.id) {
        score += 1000;
    }

    if (request.requiredCapabilities?.length) {
        score += request.requiredCapabilities.length * 10;
    }

    return score;
}

export function routeTask(
    request: AIHubRouteRequest
): AIHubRouteResult | undefined {
    const registeredCapabilities = listCapabilities();
    const requiredCapabilities = request.requiredCapabilities ?? [];
    const allRequiredCapabilitiesAvailable =
        requiredCapabilities.every((capabilityId) =>
            registeredCapabilities.some(
                (capability) =>
                    capability.id === capabilityId &&
                    capability.enabled &&
                    capability.supportedTaskTypes.includes(request.taskType)
            )
        );

    if (!allRequiredCapabilitiesAvailable) {
        return undefined;
    }

    const agents = listAgents().filter((agent) =>
        isAgentEligible(agent, request)
    );

    const providers = listProviders().filter((provider) =>
        isProviderEligible(provider, request)
    );

    const selectedAgent = agents.sort(
        (a, b) =>
            calculateAgentScore(b, request) -
            calculateAgentScore(a, request)
    )[0];

    const selectedProvider = providers.sort(
        (a, b) =>
            calculateProviderScore(b, request) -
            calculateProviderScore(a, request)
    )[0];

    if (!selectedAgent && !selectedProvider) {
        return undefined;
    }

    let provider: AIHubProvider | undefined;

    if (selectedAgent?.providerId) {
        provider = providers.find(
            (item) => item.id === selectedAgent.providerId
        );
    }

    if (!provider) {
        provider = selectedProvider;
    }

    const matchedCapabilities = registeredCapabilities.filter(
        (capability) =>
            capability.enabled &&
            capability.supportedTaskTypes.includes(request.taskType) &&
            (!request.requiredCapabilities?.length ||
                request.requiredCapabilities.includes(capability.id))
    );

    const score =
        (selectedAgent
            ? calculateAgentScore(selectedAgent, request)
            : 0) +
        (provider
            ? calculateProviderScore(provider, request)
            : 0);

    return {
        agent: selectedAgent,
        provider,
        capabilities: matchedCapabilities,
        score,
        reason: "Route selected based on availability, task type, capabilities and priority.",
    };
}

export function findBestAgent(
    request: AIHubRouteRequest
): AIHubAgent | undefined {
    return listAgents()
        .filter((agent) => isAgentEligible(agent, request))
        .sort(
            (a, b) =>
                calculateAgentScore(b, request) -
                calculateAgentScore(a, request)
        )[0];
}

export function findBestProvider(
    request: AIHubRouteRequest
): AIHubProvider | undefined {
    return listProviders()
        .filter((provider) => isProviderEligible(provider, request))
        .sort(
            (a, b) =>
                calculateProviderScore(b, request) -
                calculateProviderScore(a, request)
        )[0];
}