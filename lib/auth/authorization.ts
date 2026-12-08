
import {
    getPermissionDefinition,
    isPermissionCode,
    type PermissionScopeType,
} from "@/lib/auth/permission-catalog";
import {
    getSessionTokenFromCookie,
    hashToken,
} from "@/lib/auth/security";
import {
    hasValidStepUpSession,
} from "@/lib/auth/step-up";
import type {
    AuthorizationDatabase,
} from "@/lib/auth/governance-runtime";

export interface AuthenticatedPrincipal {
    userId: string;
    sessionId: string;
    roles: readonly string[];
    isAdmin: boolean;
    isSuperAdmin: boolean;
}

export interface PermissionScope {
    type: PermissionScopeType;
    id: string | null;
}

export class AuthorizationDeniedError extends Error {
    constructor(message = "Permission denied.") {
        super(message);
        this.name = "AuthorizationDeniedError";
    }
}

interface SessionRecord {
    user_id: string;
    session_id: string;
}

interface UserRecord {
    status: string;
    email_verified: number;
    admin_grants_epoch: number;
}

interface RoleRecord {
    role_code: string;
}

interface CatalogRecord {
    description: string;
    module_code: string;
    risk_level: string;
    requires_step_up: number;
    audience: string;
    availability: string;
}

const RESOURCE_SCOPE_COLUMNS: Record<
    Exclude<PermissionScopeType, "global">,
    string
> = {
    user: "users.id",
    seller_application: "seller_applications.id",
    shop: "shops.id",
    product: "products.id",
    category: "product_categories.id",
};

export async function getAuthenticatedPrincipal(
    db: AuthorizationDatabase,
    request: Request,
): Promise<AuthenticatedPrincipal | null> {
    const sessionToken = getSessionTokenFromCookie(
        request.headers.get("Cookie"),
    );

    if (!sessionToken) {
        return null;
    }

    const tokenHash = await hashToken(sessionToken);

    const session = await db
        .prepare(
            `SELECT
                s.id AS session_id,
                s.user_id
             FROM user_sessions s
             INNER JOIN users u ON u.id = s.user_id
             WHERE s.session_token_hash = ?
               AND s.revoked_at IS NULL
               AND julianday(s.expires_at) > julianday('now')
               AND u.status = 'active'
               AND u.email_verified = 1
             LIMIT 1`,
        )
        .bind(tokenHash)
        .first<SessionRecord>();

    if (!session) {
        return null;
    }

    const [user, roleResult] = await Promise.all([
        db
            .prepare(
                `SELECT
                    status,
                    email_verified,
                    admin_grants_epoch
                 FROM users
                 WHERE id = ?
                 LIMIT 1`,
            )
            .bind(session.user_id)
            .first<UserRecord>(),

        db
            .prepare(
                `SELECT r.role_code
                 FROM user_roles ur
                 INNER JOIN roles r ON r.id = ur.role_id
                 WHERE ur.user_id = ?
                   AND ur.status = 'active'
                   AND (
                       ur.expires_at IS NULL
                       OR julianday(ur.expires_at) > julianday('now')
                   )`,
            )
            .bind(session.user_id)
            .all<RoleRecord>(),
    ]);

    if (
        !user ||
        user.status !== "active" ||
        user.email_verified !== 1
    ) {
        return null;
    }

    const roles = roleResult.results.map(
        (role) => role.role_code,
    );

    const isSuperAdmin =
        roles.includes("super_admin") &&
        (
            await db
                .prepare(
                    `SELECT 1
                     FROM user_roles ur
                     INNER JOIN roles r ON r.id = ur.role_id
                     WHERE ur.user_id = ?
                       AND r.role_code = 'super_admin'
                       AND ur.status = 'active'
                       AND ur.expires_at IS NULL
                     LIMIT 1`,
                )
                .bind(session.user_id)
                .first()
        ) !== null;

    const isAdmin =
        roles.includes("admin") &&
        (
            await db
                .prepare(
                    `SELECT 1
                     FROM user_roles ur
                     INNER JOIN roles r ON r.id = ur.role_id
                     INNER JOIN admin_permission_grants g
                        ON g.target_user_id = ur.user_id
                     INNER JOIN permission_catalog p
                        ON p.permission_code = g.permission_code
                     WHERE ur.user_id = ?
                       AND r.role_code = 'admin'
                       AND ur.status = 'active'
                       AND (
                           ur.expires_at IS NULL
                           OR julianday(ur.expires_at) > julianday('now')
                       )
                       AND g.status = 'active'
                       AND g.account_grant_epoch = ?
                       AND p.availability = 'enabled'
                       AND julianday(g.starts_at) <= julianday('now')
                       AND julianday(g.expires_at) > julianday('now')
                     LIMIT 1`,
                )
                .bind(
                    session.user_id,
                    user.admin_grants_epoch,
                )
                .first()
        ) !== null;

    return {
        userId: session.user_id,
        sessionId: session.session_id,
        roles,
        isAdmin,
        isSuperAdmin,
    };
}

async function getMirroredPermission(
    db: AuthorizationDatabase,
    permissionCode: string,
): Promise<boolean> {
    if (!isPermissionCode(permissionCode)) {
        return false;
    }

    const definition = getPermissionDefinition(permissionCode);

    if (!definition || definition.availability !== "enabled") {
        return false;
    }

    const [catalog, scopeResult] = await Promise.all([
        db
            .prepare(
                `SELECT
                    description,
                    module_code,
                    risk_level,
                    requires_step_up,
                    audience,
                    availability
                 FROM permission_catalog
                 WHERE permission_code = ?
                 LIMIT 1`,
            )
            .bind(permissionCode)
            .first<CatalogRecord>(),

        db
            .prepare(
                `SELECT scope_type
                 FROM permission_scope_types
                 WHERE permission_code = ?`,
            )
            .bind(permissionCode)
            .all<{ scope_type: string }>(),
    ]);

    if (
        !catalog ||
        catalog.description !== definition.description ||
        catalog.module_code !== definition.moduleCode ||
        catalog.risk_level !== definition.riskLevel ||
        catalog.requires_step_up !== Number(definition.requiresStepUp) ||
        catalog.audience !== definition.audience ||
        catalog.availability !== definition.availability
    ) {
        return false;
    }

    const databaseScopes = new Set(
        scopeResult.results.map((row) => row.scope_type),
    );

    return (
        databaseScopes.size === definition.scopeTypes.length &&
        definition.scopeTypes.every((scopeType) =>
            databaseScopes.has(scopeType),
        )
    );
}

export async function hasPermission(
    db: AuthorizationDatabase,
    principal: AuthenticatedPrincipal,
    permissionCode: string,
    scope: PermissionScope,
): Promise<boolean> {
    const definition = getPermissionDefinition(permissionCode);

    const hasRequiredRole =
        definition?.audience === "super_admin"
            ? principal.isSuperAdmin
            : principal.isAdmin;

    if (
        !hasRequiredRole ||
        !definition ||
        definition.availability !== "enabled" ||
        !definition.scopeTypes.includes(scope.type)
    ) {
        return false;
    }

    if (
        scope.type === "global"
            ? scope.id !== null
            : typeof scope.id !== "string" ||
            scope.id.length === 0 ||
            scope.id !== scope.id.trim()
    ) {
        return false;
    }

    if (
        !(await getMirroredPermission(
            db,
            permissionCode,
        ))
    ) {
        return false;
    }

    // Quyền yêu cầu Step-up phải có bằng chứng hợp lệ
    // gắn với đúng tài khoản và phiên đăng nhập.
    if (definition.requiresStepUp) {
        if (
            definition.audience !== "super_admin" ||
            !principal.isSuperAdmin ||
            !principal.sessionId ||
            !(await hasValidStepUpSession(
                db,
                principal.userId,
                principal.sessionId,
            ))
        ) {
            return false;
        }
    }

    if (definition.audience === "super_admin") {
        const superAdmin = await db
            .prepare(
                `SELECT 1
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
            .bind(principal.userId)
            .first();

        return superAdmin !== null;
    }

    const scopeKey = scope.type === "global" ? "*" : scope.id;

    const grant = await db
        .prepare(
            `SELECT 1
             FROM admin_permission_grants g
             INNER JOIN users u ON u.id = g.target_user_id
             INNER JOIN user_roles ur
                ON ur.user_id = u.id
               AND ur.role_id = 'role_admin'
               AND ur.status = 'active'
               AND (
                   ur.expires_at IS NULL
                   OR julianday(ur.expires_at) > julianday('now')
               )
             INNER JOIN permission_catalog p
                ON p.permission_code = g.permission_code
             INNER JOIN permission_scope_types pst
                ON pst.permission_code = g.permission_code
               AND pst.scope_type = g.scope_type
             WHERE g.target_user_id = ?
               AND g.permission_code = ?
               AND g.scope_type = ?
               AND g.scope_key = ?
               AND g.status = 'active'
               AND g.account_grant_epoch = u.admin_grants_epoch
               AND u.status = 'active'
               AND u.email_verified = 1
               AND p.availability = 'enabled'
               AND p.audience = 'admin'
               AND p.risk_level = ?
               AND p.requires_step_up = ?
               AND julianday(g.starts_at) <= julianday('now')
               AND julianday(g.expires_at) > julianday('now')
             LIMIT 1`,
        )
        .bind(
            principal.userId,
            permissionCode,
            scope.type,
            scopeKey,
            definition.riskLevel,
            Number(definition.requiresStepUp),
        )
        .first();

    return grant !== null;
}

export interface SqlPermissionPredicate {
    sql: string;
    bindings: readonly (string | number)[];
}

export function createResourcePermissionPredicate(
    principalId: string,
    permissionCode: string,
    scopeType: Exclude<PermissionScopeType, "global">,
): SqlPermissionPredicate {
    const definition = getPermissionDefinition(permissionCode);

    if (
        !definition ||
        definition.availability !== "enabled" ||
        definition.audience !== "admin" ||
        definition.requiresStepUp ||
        !definition.scopeTypes.includes(scopeType)
    ) {
        throw new AuthorizationDeniedError(
            "Permission is unavailable for this resource scope.",
        );
    }

    const resourceIdColumn = RESOURCE_SCOPE_COLUMNS[scopeType];

    return {
        sql: `EXISTS (
            SELECT 1
            FROM admin_permission_grants g
            INNER JOIN users grant_user ON grant_user.id = g.target_user_id
            INNER JOIN user_roles admin_role
                ON admin_role.user_id = grant_user.id
               AND admin_role.role_id = 'role_admin'
               AND admin_role.status = 'active'
               AND (
                   admin_role.expires_at IS NULL
                   OR julianday(admin_role.expires_at) > julianday('now')
               )
            INNER JOIN permission_catalog p
                ON p.permission_code = g.permission_code
            INNER JOIN permission_scope_types pst
                ON pst.permission_code = g.permission_code
               AND pst.scope_type = g.scope_type
            WHERE g.target_user_id = ?
              AND g.permission_code = ?
              AND g.status = 'active'
              AND g.account_grant_epoch = grant_user.admin_grants_epoch
              AND grant_user.status = 'active'
              AND grant_user.email_verified = 1
              AND p.availability = 'enabled'
              AND p.audience = 'admin'
              AND p.risk_level = ?
              AND p.requires_step_up = ?
              AND julianday(g.starts_at) <= julianday('now')
              AND julianday(g.expires_at) > julianday('now')
              AND (
                  (g.scope_type = 'global' AND g.scope_key = '*')
                  OR (
                      g.scope_type = ?
                      AND g.scope_id = ${resourceIdColumn}
                  )
              )
        )`,
        bindings: [
            principalId,
            permissionCode,
            definition.riskLevel,
            Number(definition.requiresStepUp),
            scopeType,
        ],
    };
}
