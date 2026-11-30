import type { AIHubAgent } from "../types";

const agents = new Map<string, AIHubAgent>();

export function registerAgent(agent: AIHubAgent): AIHubAgent {
  agents.set(agent.id, agent);
  return agent;
}

export function getAgent(id: string): AIHubAgent | undefined {
  return agents.get(id);
}

export function listAgents(): AIHubAgent[] {
  return Array.from(agents.values());
}

export function updateAgent(
  id: string,
  updates: Partial<Omit<AIHubAgent, "id" | "createdAt">>
): AIHubAgent | undefined {
  const current = agents.get(id);
  if (!current) return undefined;

  const updated: AIHubAgent = {
    ...current,
    ...updates,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  };

  agents.set(id, updated);
  return updated;
}
