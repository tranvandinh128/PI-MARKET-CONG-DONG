import type { AIHubProvider } from "../types";

const providers = new Map<string, AIHubProvider>();

export function registerProvider(provider: AIHubProvider): AIHubProvider {
  providers.set(provider.id, provider);
  return provider;
}

export function getProvider(id: string): AIHubProvider | undefined {
  return providers.get(id);
}

export function listProviders(): AIHubProvider[] {
  return Array.from(providers.values());
}
