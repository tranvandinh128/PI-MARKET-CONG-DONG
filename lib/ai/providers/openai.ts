import { env } from "cloudflare:workers";
import type {
    AIProvider,
    AIProviderRequest,
    AIProviderResponse,
} from "../types";

interface OpenAIEnvironment {
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
}

interface OpenAIResponseBody {
    model?: string;
    output?: Array<{
        type?: string;
        content?: Array<{
            type?: string;
            text?: string;
        }>;
    }>;
    usage?: {
        input_tokens?: number;
        output_tokens?: number;
        total_tokens?: number;
    };
    error?: {
        message?: string;
        code?: string;
    };
}

export class OpenAIProvider implements AIProvider {
    async generate(
        request: AIProviderRequest,
    ): Promise<AIProviderResponse> {
        const runtimeEnv = env as unknown as OpenAIEnvironment;
        const apiKey = runtimeEnv.OPENAI_API_KEY?.trim();

        if (!apiKey) {
            throw new Error("OPENAI_API_KEY_NOT_CONFIGURED");
        }

        const model =
            request.model?.trim() ||
            runtimeEnv.OPENAI_MODEL?.trim() ||
            "gpt-6-astra";

        const response = await fetch(
            "https://api.openai.com/v1/responses",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model,
                    input: request.messages.map((message) => ({
                        role: message.role,
                        content: message.content,
                    })),
                    max_output_tokens: request.maxTokens ?? 2048,
                }),
            },
        );

        if (!response.ok) {
            console.error(
                "OpenAI API request failed.",
                { status: response.status },
            );
            throw new Error("OPENAI_API_REQUEST_FAILED");
        }

        const data =
            await response.json() as OpenAIResponseBody;

        const content = (data.output ?? [])
            .filter((item) => item.type === "message")
            .flatMap((item) => item.content ?? [])
            .filter((item) => item.type === "output_text")
            .map((item) => item.text ?? "")
            .join("")
            .trim();

        if (!content) {
            throw new Error("OPENAI_EMPTY_RESPONSE");
        }

        return {
            content,
            provider: "openai",
            model: data.model ?? model,
            usage: data.usage
                ? {
                    inputTokens: data.usage.input_tokens,
                    outputTokens: data.usage.output_tokens,
                    totalTokens: data.usage.total_tokens,
                }
                : undefined,
        };
    }
}
