
import type { AIAssistantType } from "@/lib/ai/types";

export type AIConversationType = "seller" | "admin";
export type AIConversationMessageRole = "user" | "assistant";

export interface AIConversation {
    id: string;
    user_id: string;
    assistant_type: AIConversationType;
    title: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    purge_after: string | null;
}

export interface AIStoredMessage {
    id: string;
    conversation_id: string;
    role: AIConversationMessageRole;
    content: string;
    provider: string | null;
    model: string | null;
    input_tokens: number;
    output_tokens: number;
    created_at: string;
}

export interface CreateConversationInput {
    userId: string;
    assistantType: AIConversationType;
    title?: string;
}

export interface SaveMessageInput {
    userId: string;
    assistantType: AIConversationType;
    conversationId: string;
    role: AIConversationMessageRole;
    content: string;
    provider?: string;
    model?: string;
    inputTokens?: number;
    outputTokens?: number;
}

const MAX_HISTORY_MESSAGES = 50;
const MAX_TITLE_LENGTH = 120;

function createId(): string {
    return crypto.randomUUID();
}

function normalizeAssistantType(
    assistantType: AIAssistantType,
): AIConversationType {
    if (
        assistantType !== "seller" &&
        assistantType !== "admin"
    ) {
        throw new Error("INVALID_AI_ASSISTANT_TYPE");
    }

    return assistantType;
}

/**
 * Tạo cuộc trò chuyện mới.
 */
export async function createAIConversation(
    db: D1Database,
    input: CreateConversationInput,
): Promise<AIConversation> {
    const assistantType = normalizeAssistantType(
        input.assistantType,
    );

    if (!input.userId.trim()) {
        throw new Error("INVALID_USER_ID");
    }

    const id = createId();
    const title = input.title?.trim()
        ? input.title.trim().slice(0, MAX_TITLE_LENGTH)
        : null;

    await db.prepare(`
        INSERT INTO ai_conversations (
            id,
            user_id,
            assistant_type,
            title
        )
        VALUES (?, ?, ?, ?)
    `).bind(
        id,
        input.userId,
        assistantType,
        title,
    ).run();

    const conversation = await db.prepare(`
        SELECT *
        FROM ai_conversations
        WHERE id = ?
          AND user_id = ?
          AND assistant_type = ?
          AND deleted_at IS NULL
        LIMIT 1
    `).bind(
        id,
        input.userId,
        assistantType,
    ).first<AIConversation>();

    if (!conversation) {
        throw new Error("AI_CONVERSATION_CREATE_FAILED");
    }

    return conversation;
}

/**
 * Lấy danh sách cuộc trò chuyện chưa bị ẩn.
 */
export async function listAIConversations(
    db: D1Database,
    userId: string,
    assistantType: AIConversationType,
    limit = 30,
): Promise<AIConversation[]> {
    const type = normalizeAssistantType(assistantType);
    const safeLimit = Math.max(
        1,
        Math.min(Math.floor(limit), 100),
    );

    const result = await db.prepare(`
        SELECT *
        FROM ai_conversations
        WHERE user_id = ?
          AND assistant_type = ?
          AND deleted_at IS NULL
        ORDER BY updated_at DESC
        LIMIT ?
    `).bind(
        userId,
        type,
        safeLimit,
    ).all<AIConversation>();

    return result.results ?? [];
}

/**
 * Đọc một cuộc trò chuyện và tối đa 50 tin nhắn mới nhất.
 * Tin nhắn được trả về theo thứ tự thời gian tăng dần.
 */
export async function getAIConversation(
    db: D1Database,
    userId: string,
    assistantType: AIConversationType,
    conversationId: string,
): Promise<{
    conversation: AIConversation;
    messages: AIStoredMessage[];
} | null> {
    const type = normalizeAssistantType(assistantType);

    const conversation = await db.prepare(`
        SELECT *
        FROM ai_conversations
        WHERE id = ?
          AND user_id = ?
          AND assistant_type = ?
          AND deleted_at IS NULL
        LIMIT 1
    `).bind(
        conversationId,
        userId,
        type,
    ).first<AIConversation>();

    if (!conversation) {
        return null;
    }

    const result = await db.prepare(`
        SELECT *
        FROM ai_messages
        WHERE conversation_id = ?
        ORDER BY created_at DESC, id DESC
        LIMIT ?
    `).bind(
        conversationId,
        MAX_HISTORY_MESSAGES,
    ).all<AIStoredMessage>();

    const messages = [...(result.results ?? [])].reverse();

    return {
        conversation,
        messages,
    };
}

/**
 * Lưu một tin nhắn.
 * Chỉ lưu nếu cuộc trò chuyện thuộc đúng tài khoản,
 * đúng loại trợ lý và chưa bị ẩn.
 */
export async function saveAIConversationMessage(
    db: D1Database,
    input: SaveMessageInput,
): Promise<string> {
    const assistantType = normalizeAssistantType(
        input.assistantType,
    );

    const content = input.content.trim();

    if (!content) {
        throw new Error("EMPTY_AI_MESSAGE");
    }

    if (content.length > 20000) {
        throw new Error("AI_MESSAGE_TOO_LONG");
    }

    const messageId = createId();

    const result = await db.prepare(`
        INSERT INTO ai_messages (
            id,
            conversation_id,
            role,
            content,
            provider,
            model,
            input_tokens,
            output_tokens
        )
        SELECT
            ?,
            c.id,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?
        FROM ai_conversations AS c
        WHERE c.id = ?
          AND c.user_id = ?
          AND c.assistant_type = ?
          AND c.deleted_at IS NULL
    `).bind(
        messageId,
        input.role,
        content,
        input.provider ?? null,
        input.model ?? null,
        Math.max(0, input.inputTokens ?? 0),
        Math.max(0, input.outputTokens ?? 0),
        input.conversationId,
        input.userId,
        assistantType,
    ).run();

    if (!result.meta.changes) {
        throw new Error("AI_CONVERSATION_NOT_FOUND_OR_FORBIDDEN");
    }

    await db.prepare(`
        UPDATE ai_conversations
        SET updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND user_id = ?
          AND assistant_type = ?
          AND deleted_at IS NULL
    `).bind(
        input.conversationId,
        input.userId,
        assistantType,
    ).run();

    return messageId;
}

/**
 * Cập nhật tiêu đề do AI đề xuất.
 * Không ghi đè tiêu đề đã có.
 */
export async function updateAIConversationTitle(
    db: D1Database,
    userId: string,
    assistantType: AIConversationType,
    conversationId: string,
    title: string,
): Promise<boolean> {
    const type = normalizeAssistantType(assistantType);
    const normalizedTitle = title.trim().slice(
        0,
        MAX_TITLE_LENGTH,
    );

    if (!normalizedTitle) {
        return false;
    }

    const result = await db.prepare(`
        UPDATE ai_conversations
        SET title = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND user_id = ?
          AND assistant_type = ?
          AND deleted_at IS NULL
          AND (title IS NULL OR TRIM(title) = '')
    `).bind(
        normalizedTitle,
        conversationId,
        userId,
        type,
    ).run();

    return result.meta.changes > 0;
}

/**
 * Ẩn cuộc trò chuyện.
 * Dữ liệu được giữ lại trong 30 ngày trước khi xóa vật lý.
 */
export async function softDeleteAIConversation(
    db: D1Database,
    userId: string,
    assistantType: AIConversationType,
    conversationId: string,
): Promise<boolean> {
    const type = normalizeAssistantType(assistantType);

    const result = await db.prepare(`
        UPDATE ai_conversations
        SET deleted_at = CURRENT_TIMESTAMP,
            purge_after = datetime('now', '+30 days'),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND user_id = ?
          AND assistant_type = ?
          AND deleted_at IS NULL
    `).bind(
        conversationId,
        userId,
        type,
    ).run();

    return result.meta.changes > 0;
}
