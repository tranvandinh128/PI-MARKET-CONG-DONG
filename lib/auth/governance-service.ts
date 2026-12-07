import type { AuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    AuthorizationDeniedError,
} from "@/lib/auth/authorization";
import {
    getPermissionDefinition,
    isPermissionCode,
    type PermissionScopeType,
} from "@/lib/auth/permission-catalog";
import {
    resolveEnvironmentAlias,
    type AuthorizationDatabase,
    type EnvironmentAlias,
} from "@/lib/auth/governance-runtime";
import {
    verifyStepUpPassword,
} from "@/lib/auth/step-up";

export class GovernanceServiceError extends Error {
    readonly code:
        | "invalid_input"
        | "permission_locked"
        | "conflict";

    constructor(
        message: string,
        code:
            | "invalid_input"
            | "permission_locked"
            | "conflict",
    ) {
        super(message);
        this.name = "GovernanceServiceError";
        this.code = code;
    }
}

export interface CreateGrantRequestInput {
    targetUserId: string;
    permissionCode: string;
    scopeType: PermissionScopeType;
    scopeId: string | null;
    expiresAt: string;
    reason: string;
}

interface SuperAdminRecord {
    id: number;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export interface PendingGrantRequest {
    id: string;
    target_user_id: string;
    requested_by_user_id: string;
    permission_code: string;
    scope_type: PermissionScopeType;
    scope_id: string | null;
    requested_expires_at: string;
    reason: string;
    created_at: string;
}

function validateReason(reason: string): string {
    const normalized = reason.trim();

    if (normalized.length < 10 || normalized.length > 2000) {
        throw new GovernanceServiceError(
            "Lý do phải từ 10 đến 2000 ký tự.",
            "invalid_input",
        );
    }

    return normalized;
}

function validateScope(
    scopeType: PermissionScopeType,
    scopeId: string | null,
): string {
    if (scopeType === "global") {
        if (scopeId !== null) {
            throw new GovernanceServiceError(
                "Phạm vi global không được có scope ID.",
                "invalid_input",
            );
        }

        return "*";
    }

    if (
        typeof scopeId !== "string" ||
        scopeId.length === 0 ||
        scopeId !== scopeId.trim()
    ) {
        throw new GovernanceServiceError(
            "Phạm vi tài nguyên cần có ID hợp lệ.",
            "invalid_input",
        );
    }

    return scopeId;
}

function validateExpiry(value: string): string {
    const timestamp = Date.parse(value);

    if (!Number.isFinite(timestamp) || timestamp <= Date.now()) {
        throw new GovernanceServiceError(
            "Thời hạn quyền phải ở tương lai.",
            "invalid_input",
        );
    }

    return new Date(timestamp).toISOString();
}

async function requireActiveSuperAdmin(
    db: AuthorizationDatabase,
    userId: string,
): Promise<void> {
    const result = await db
        .prepare(
            `SELECT 1 AS id
             FROM users u
             INNER JOIN user_roles ur ON ur.user_id = u.id
             INNER JOIN roles r ON r.id = ur.role_id
             WHERE u.id = ?
               AND u.status = 'active'
               AND u.email_verified = 1
               AND r.role_code = 'super_admin'
               AND ur.status = 'active'
               AND ur.expires_at IS NULL
             LIMIT 1`,
        )
        .bind(userId)
        .first<SuperAdminRecord>();

    if (!result) {
        throw new AuthorizationDeniedError(
            "Thao tác này chỉ dành cho Super Admin đang hoạt động.",
        );
    }
}

function assertOneChange(result: MutationResult): void {
    if (result.meta.changes !== 1) {
        throw new GovernanceServiceError(
            "Bản ghi đã thay đổi hoặc không còn ở trạng thái yêu cầu.",
            "conflict",
        );
    }
}

export async function createGrantRequest(
    db: AuthorizationDatabase,
    requester: AuthenticatedPrincipal,
    environmentValue: unknown,
    input: CreateGrantRequestInput,
): Promise<{ id: string; status: "pending" }> {
    const environmentAlias: EnvironmentAlias =
        resolveEnvironmentAlias(environmentValue);
    const definition = isPermissionCode(input.permissionCode)
        ? getPermissionDefinition(input.permissionCode)
        : null;

    if (!definition || !definition.scopeTypes.includes(input.scopeType)) {
        throw new GovernanceServiceError(
            "Quyền hoặc phạm vi yêu cầu không tồn tại.",
            "invalid_input",
        );
    }

    if (definition.availability !== "enabled") {
        throw new GovernanceServiceError(
            "Quyền này đang bị khóa cho đến khi API được triển khai và phê duyệt.",
            "permission_locked",
        );
    }

    if (
        typeof input.targetUserId !== "string" ||
        input.targetUserId.length === 0 ||
        input.targetUserId.length > 128 ||
        input.targetUserId !== input.targetUserId.trim()
    ) {
        throw new GovernanceServiceError(
            "Tài khoản nhận quyền không hợp lệ.",
            "invalid_input",
        );
    }

    const scopeKey = validateScope(input.scopeType, input.scopeId);
    const expiresAt = validateExpiry(input.expiresAt);
    const reason = validateReason(input.reason);
    const requestId = crypto.randomUUID();
    const operationId = crypto.randomUUID();

    const result = await db
        .prepare(
            `INSERT INTO admin_grant_requests (
                id,
                target_user_id,
                requested_by_user_id,
                permission_code,
                scope_type,
                scope_id,
                scope_key,
                requested_expires_at,
                reason,
                operation_id,
                environment_alias
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
            requestId,
            input.targetUserId,
            requester.userId,
            input.permissionCode,
            input.scopeType,
            input.scopeId,
            scopeKey,
            expiresAt,
            reason,
            operationId,
            environmentAlias,
        )
        .run<MutationResult>();

    assertOneChange(result);

    return { id: requestId, status: "pending" };
}

export async function listPendingGrantRequests(
    db: AuthorizationDatabase,
    principal: AuthenticatedPrincipal,
    password: string,
    request: Request,
): Promise<PendingGrantRequest[]> {
    await requireActiveSuperAdmin(db, principal.userId);
    await verifyStepUpPassword(db, principal.userId, password, request);

    const result = await db
        .prepare(
            `SELECT id, target_user_id, requested_by_user_id,
                    permission_code, scope_type, scope_id,
                    requested_expires_at, reason, created_at
             FROM admin_grant_requests
             WHERE status = 'pending'
             ORDER BY created_at DESC, id
             LIMIT 100`,
        )
        .bind()
        .all<PendingGrantRequest>();

    return result.results;
}

export async function decideGrantRequest(
    db: AuthorizationDatabase,
    approver: AuthenticatedPrincipal,
    environmentValue: unknown,
    requestId: string,
    decision: "approved" | "rejected",
    reasonValue: string,
    password: string,
    request: Request,
): Promise<{ status: "approved" | "rejected"; operationId: string }> {
    await requireActiveSuperAdmin(db, approver.userId);
    const environmentAlias: EnvironmentAlias =
        resolveEnvironmentAlias(environmentValue);
    const reason = validateReason(reasonValue);

    if (!/^[\w-]{1,128}$/.test(requestId)) {
        throw new GovernanceServiceError(
            "Mã yêu cầu không hợp lệ.",
            "invalid_input",
        );
    }

    await verifyStepUpPassword(db, approver.userId, password, request);

    const operationId = crypto.randomUUID();
    const grantId = decision === "approved"
        ? crypto.randomUUID()
        : null;
    const approvalId = crypto.randomUUID();
    const result = await db
        .prepare(
            `INSERT INTO admin_approval_records (
                id,
                request_id,
                approver_user_id,
                decision,
                reason,
                operation_id,
                new_grant_id,
                approval_reference,
                environment_alias
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
            approvalId,
            requestId,
            approver.userId,
            decision,
            reason,
            operationId,
            grantId,
            `admin-grant-request:${requestId}`,
            environmentAlias,
        )
        .run<MutationResult>();

    assertOneChange(result);

    return { status: decision, operationId };
}

export async function revokeAdminGrant(
    db: AuthorizationDatabase,
    actor: AuthenticatedPrincipal,
    environmentValue: unknown,
    grantId: string,
    reasonValue: string,
    password: string,
    request: Request,
): Promise<{ status: "revoked"; operationId: string }> {
    await requireActiveSuperAdmin(db, actor.userId);
    const environmentAlias: EnvironmentAlias =
        resolveEnvironmentAlias(environmentValue);
    const reason = validateReason(reasonValue);

    if (!/^[\w-]{1,128}$/.test(grantId)) {
        throw new GovernanceServiceError(
            "Mã quyền không hợp lệ.",
            "invalid_input",
        );
    }

    await verifyStepUpPassword(db, actor.userId, password, request);

    const operationId = crypto.randomUUID();
    const result = await db
        .prepare(
            `UPDATE admin_permission_grants
             SET status = 'revoked',
                 status_changed_by_user_id = ?,
                 status_changed_at = CURRENT_TIMESTAMP,
                 status_reason = ?,
                 status_operation_id = ?,
                 status_environment_alias = ?
             WHERE id = ?
               AND status = 'active'`,
        )
        .bind(
            actor.userId,
            reason,
            operationId,
            environmentAlias,
            grantId,
        )
        .run<MutationResult>();

    assertOneChange(result);

    return { status: "revoked", operationId };
}
