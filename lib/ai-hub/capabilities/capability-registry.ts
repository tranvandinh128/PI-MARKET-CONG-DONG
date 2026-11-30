import type { AIHubCapability } from "../types";

const capabilities = new Map<string, AIHubCapability>();

export function registerCapability(
    capability: AIHubCapability
): AIHubCapability {
    capabilities.set(capability.id, capability);
    return capability;
}

export function getCapability(
    id: string
): AIHubCapability | undefined {
    return capabilities.get(id);
}

export function listCapabilities(): AIHubCapability[] {
    return Array.from(capabilities.values());
}

export function updateCapability(
    id: string,
    updates: Partial<Omit<AIHubCapability, "id" | "createdAt">>
): AIHubCapability | undefined {
    const current = capabilities.get(id);
    if (!current) return undefined;

    const updated: AIHubCapability = {
        ...current,
        ...updates,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
    };

    capabilities.set(id, updated);
    return updated;
}

export function removeCapability(id: string): boolean {
    return capabilities.delete(id);
}