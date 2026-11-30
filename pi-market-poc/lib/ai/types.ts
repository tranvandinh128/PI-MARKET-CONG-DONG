export type AIAssistantType =
    | "user"
    | "seller"
    | "admin";

export type AIMessageRole =
    | "system"
    | "user"
    | "assistant";

export interface AIMessage {
    role: AIMessageRole;
    content: string;
}

export interface AIUserContext {
    userId: string;
    displayName?: string;
    assistantType: AIAssistantType;
    permissions: string[];
}

export interface AIRequest {
    assistantType: AIAssistantType;
    message: string;
    conversationId?: string;
}

export interface AIResponse {
    success: boolean;
    message: string;
    conversationId?: string;
    provider?: string;
    model?: string;
    usage?: AIUsage;
}

export interface AIUsage {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
}

export interface AIProviderRequest {
    messages: AIMessage[];
    model?: string;
    temperature?: number;
    maxTokens?: number;
}

export interface AIProviderResponse {
    content: string;
    provider: string;
    model: string;
    usage?: AIUsage;
}

export interface AIProvider {
    generate(
        request: AIProviderRequest,
    ): Promise<AIProviderResponse>;
}

export interface AIError {
    code: string;
    message: string;
}