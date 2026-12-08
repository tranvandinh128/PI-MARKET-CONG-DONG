
import { env } from "cloudflare:workers";
import type {
    AIProvider,
    AIProviderRequest,
    AIProviderResponse,
} from "../types";

interface GoogleAIEnvironment {
    GEMINI_API_KEY?: string;
    GEMINI_MODEL?: string;
}

interface GeminiResponseBody {
    modelVersion?: string;
    candidates?: Array<{
        content?: {
            parts?: Array<{
                text?: string;
            }>;
        };
    }>;
    usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
    };
}

export class GoogleAIProvider implements AIProvider {
    async generate(
        request: AIProviderRequest,
    ): Promise<AIProviderResponse> {
        const runtimeEnv = env as unknown as GoogleAIEnvironment;
        const apiKey = runtimeEnv.GEMINI_API_KEY?.trim();

        if (!apiKey) {
            throw new Error("GEMINI_API_KEY_NOT_CONFIGURED");
        }

        const model =
            request.model?.trim() ||
            runtimeEnv.GEMINI_MODEL?.trim() ||
            "gemini-3.8-flash";

        const systemMessage = request.messages
            .filter((message) => message.role === "system")
            .map((message) => message.content)
            .join("\n\n");

        const contents = request.messages
            .filter((message) => message.role !== "system")
            .map((message) => ({
                role: message.role === "assistant" ? "model" : "user",
                parts: [{ text: message.content }],
            }));

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
                method: "POST",
                headers: {
                    "x-goog-api-key": apiKey,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    systemInstruction: systemMessage
                        ? { parts: [{ text: systemMessage }] }
                        : undefined,
                    contents,
                    generationConfig: {
                        temperature: request.temperature ?? 0.7,
                        maxOutputTokens: request.maxTokens ?? 2048,
                    },
                }),
            },
        );

        if (!response.ok) {
            console.error("Gemini API request failed.", {
                status: response.status,
            });
            throw new Error("GEMINI_API_REQUEST_FAILED");
        }

        const data =
            await response.json() as GeminiResponseBody;

        const content = (data.candidates ?? [])
            .flatMap((candidate) => candidate.content?.parts ?? [])
            .map((part) => part.text ?? "")
            .join("")
            .trim();

        if (!content) {
            throw new Error("GEMINI_EMPTY_RESPONSE");
        }

        return {
            content,
            provider: "google",
            model: data.modelVersion ?? model,
            usage: data.usageMetadata
                ? {
                    inputTokens: data.usageMetadata.promptTokenCount,
                    outputTokens: data.usageMetadata.candidatesTokenCount,
                    totalTokens: data.usageMetadata.totalTokenCount,
                }
                : undefined,
        };
    }
}
