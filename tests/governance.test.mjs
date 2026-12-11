import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier.startsWith("@/")) {
            return nextResolve(
                new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href,
                context,
            );
        }

        return nextResolve(specifier, context);
    },
});

const { PERMISSION_REGISTRY } = await import(
    "../lib/auth/permission-catalog.ts"
);
const {
    createResourcePermissionPredicate,
    getAuthenticatedPrincipal,
    hasPermission,
} = await import("../lib/auth/authorization.ts");
const {
    createGrantRequest,
    decideGrantRequest,
    listPendingGrantRequests,
    revokeAdminGrant,
    GovernanceServiceError,
} = await import("../lib/auth/governance-service.ts");
const { hashPassword, hashToken } = await import("../lib/auth/security.ts");
const { StepUpAuthenticationError } = await import(
    "../lib/auth/step-up.ts"
);
const TEST_SUPER_ADMIN_PASSWORD = "governance-test-password";
const TEST_SUPER_ADMIN_PASSWORD_HASH = await hashPassword(
    TEST_SUPER_ADMIN_PASSWORD,
);

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
    "../migrations/0016_admin_step_up_sessions.sql",
    "../migrations/0018_sync_ai_admin_permission_metadata.sql",
    "../migrations/0019_add_ai_admin_global_scope.sql",
];

function createDatabase() {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");

    const d1 = {
        prepare(query) {
            const statement = sqlite.prepare(query);

            return {
                bind(...values) {
                    return {
                        async first() {
                            return statement.get(...values) ?? null;
                        },
                        async all() {
                            return {
                                results: statement.all(...values),
                            };
                        },
                        async run() {
                            const result = statement.run(...values);

                            return {
                                meta: {
                                    changes: Number(result.changes),
                                },
                            };
                        },
                    };
                },
            };
        },
        async batch(statements) {
            sqlite.exec("BEGIN");
            try {
                const results = [];
                for (const statement of statements) {
                    results.push(await statement.run());
                }
                sqlite.exec("COMMIT");
                return results;
            } catch (error) {
                sqlite.exec("ROLLBACK");
                throw error;
            }
        },
    };

    return {
        sqlite,
        d1,
        close() {
            sqlite.close();
        },
    };
}

async function applyMigrations(sqlite) {
    for (const migrationPath of migrationPaths) {
        const sql = await readFile(
            new URL(migrationPath, import.meta.url),
            "utf8",
        );
        sqlite.exec(sql);
    }
}

function insertUser(sqlite, userId) {
    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES (?, ?, 'active', 1)`,
    ).run(userId, userId);
}

async function createSession(sqlite, userId) {
    const token = `session-${userId}`;
    sqlite.prepare(
        `INSERT INTO user_sessions (
            id, user_id, session_token_hash, expires_at
         ) VALUES (?, ?, ?, datetime('now', '+1 day'))`,
    ).run(`session-id-${userId}`, userId, await hashToken(token));
    return token;
}

function insertApproval(
    sqlite,
    requestId,
    decision,
    reason = "Quyết định kiểm thử.",
) {
    const operationId = `operation-${crypto.randomUUID()}`;
    const grantId =
        decision === "approved" ? `grant-${crypto.randomUUID()}` : null;

    sqlite.prepare(
        `INSERT INTO admin_approval_records (
            id, request_id, approver_user_id, decision, reason,
            operation_id, new_grant_id, approval_reference, environment_alias
         ) VALUES (?, ?, 'super', ?, ?, ?, ?, ?, 'local')`,
    ).run(
        `approval-${crypto.randomUUID()}`,
        requestId,
        decision,
        reason,
        operationId,
        grantId,
        `admin-grant-request:${requestId}`,
    );
}

async function authenticatedPrincipal(d1, userId, token) {
    const principal = await getAuthenticatedPrincipal(
        d1,
        new Request("https://example.test", {
            headers: { Cookie: `yeupi_session=${token}` },
        }),
    );

    assert.ok(principal, `expected active session for ${userId}`);
    assert.equal(principal.userId, userId);
    return principal;
}

async function createAdminFixture() {
    const fixture = createDatabase();
    await applyMigrations(fixture.sqlite);

    for (const userId of ["super", "admin", "member-a", "member-b"]) {
        insertUser(fixture.sqlite, userId);
    }

    fixture.sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status
         ) VALUES ('super-role', 'super', 'role_super_admin', NULL, 'active')`,
    ).run();
    fixture.sqlite.prepare(
        `INSERT INTO user_auth_methods (
            id, user_id, provider, provider_user_id, email,
            password_hash, is_primary
         ) VALUES (
            'super-email-auth', 'super', 'email',
            'super@example.test', 'super@example.test', ?, 1
         )`,
    ).run(TEST_SUPER_ADMIN_PASSWORD_HASH);

    const superToken = await createSession(fixture.sqlite, "super");
    const adminToken = await createSession(fixture.sqlite, "admin");

    return {
        ...fixture,
        superToken,
        superPrincipal: await authenticatedPrincipal(
            fixture.d1,
            "super",
            superToken,
        ),
        adminPrincipal: await authenticatedPrincipal(
            fixture.d1,
            "admin",
            adminToken,
        ),
    };
}

function stepUpRequest(sessionToken) {
    return new Request("https://example.test", {
        headers: {
            Cookie: `yeupi_session=${sessionToken}`,
            "CF-Connecting-IP": "192.0.2.10",
            "User-Agent": "governance-test",
        },
    });
}

test("permission registry and D1 mirror have matching metadata and scopes", async () => {
    const fixture = createDatabase();

    try {
        await applyMigrations(fixture.sqlite);
        const definitions = fixture.sqlite
            .prepare(
                `SELECT permission_code, description, module_code,
                        risk_level, requires_step_up, audience, availability
                 FROM permission_catalog`,
            )
            .all();

        assert.equal(
            definitions.length,
            Object.keys(PERMISSION_REGISTRY).length,
        );

        for (const row of definitions) {
            const definition = PERMISSION_REGISTRY[row.permission_code];
            assert.ok(definition, `registry entry for ${row.permission_code}`);
            assert.equal(row.description, definition.description);
            assert.equal(row.module_code, definition.moduleCode);
            assert.equal(row.risk_level, definition.riskLevel);
            assert.equal(
                row.requires_step_up,
                Number(definition.requiresStepUp),
            );
            assert.equal(row.audience, definition.audience);
            assert.equal(row.availability, definition.availability);

            const scopes = fixture.sqlite
                .prepare(
                    `SELECT scope_type
                     FROM permission_scope_types
                     WHERE permission_code = ?
                     ORDER BY scope_type`,
                )
                .all(row.permission_code)
                .map((scope) => scope.scope_type);

            assert.deepEqual(
                scopes,
                [...definition.scopeTypes].sort(),
                `scopes for ${row.permission_code}`,
            );
        }
    } finally {
        fixture.close();
    }
});

test("locked permissions cannot be requested and expired sessions are denied", async () => {
    const fixture = await createAdminFixture();

    try {
        await assert.rejects(
            createGrantRequest(
                fixture.d1,
                fixture.adminPrincipal,
                "local",
                {
                    targetUserId: "admin",
                    permissionCode: "members.read",
                    scopeType: "global",
                    scopeId: null,
                    expiresAt: new Date(Date.now() + 60_000).toISOString(),
                    reason: "Nhu cầu kiểm thử quyền đọc.",
                },
            ),
            (error) =>
                error instanceof GovernanceServiceError &&
                error.code === "permission_locked",
        );

        const originalAuditAvailability =
            PERMISSION_REGISTRY["security.audit.read"].availability;
        PERMISSION_REGISTRY["security.audit.read"].availability = "enabled";
        fixture.sqlite.prepare(
            `UPDATE permission_catalog
             SET availability = 'enabled'
             WHERE permission_code = 'security.audit.read'`,
        ).run();
        assert.equal(
            await hasPermission(
                fixture.d1,
                fixture.superPrincipal,
                "security.audit.read",
                { type: "global", id: null },
            ),
            false,
        );
        PERMISSION_REGISTRY["security.audit.read"].availability =
            originalAuditAvailability;
        fixture.sqlite.prepare(
            `UPDATE permission_catalog
             SET availability = 'locked'
             WHERE permission_code = 'security.audit.read'`,
        ).run();

        fixture.sqlite.prepare(
            `UPDATE user_sessions
             SET expires_at = datetime('now', '-1 minute')
             WHERE user_id = 'admin'`,
        ).run();
        const principal = await getAuthenticatedPrincipal(
            fixture.d1,
            new Request("https://example.test", {
                headers: { Cookie: "yeupi_session=session-admin" },
            }),
        );
        assert.equal(principal, null);
    } finally {
        fixture.close();
    }
});

test("global pending requests are unique and rejected approvals are audited", async () => {
    const fixture = await createAdminFixture();

    try {
        const insertRequest = fixture.sqlite.prepare(
            `INSERT INTO admin_grant_requests (
                id, target_user_id, requested_by_user_id,
                permission_code, scope_type, scope_id, scope_key,
                requested_expires_at, reason, operation_id, environment_alias
             ) VALUES (?, 'admin', 'admin', 'members.read', 'global', NULL,
                '*', ?, 'Yêu cầu quyền đọc hồ sơ.', ?, 'local')`,
        );
        const expiresAt = new Date(Date.now() + 60 * 60_000).toISOString();
        insertRequest.run(
            "request-one",
            expiresAt,
            "request-operation-one",
        );

        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE operation_id = 'request-operation-one'`,
                )
                .get().count,
            1,
        );
        assert.throws(
            () =>
                insertRequest.run(
                    "request-two",
                    expiresAt,
                    "request-operation-two",
                ),
            /UNIQUE constraint failed/,
        );
        assert.throws(
            () =>
                fixture.sqlite.prepare(
                    `UPDATE admin_grant_requests
                     SET status = 'approved'
                     WHERE id = 'request-one'`,
                ).run(),
            /grant_request_decision_requires_approval_record/,
        );
        assert.throws(
            () =>
                insertApproval(
                    fixture.sqlite,
                    "request-one",
                    "approved",
                    "Thử cấp quyền đang khóa.",
                ),
            /grant_permission_locked_or_sensitive/,
        );

        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_approval_audit
             BEFORE INSERT ON privileged_operation_audit_logs
             WHEN NEW.action_code = 'admin.grant_request.rejected'
             BEGIN
                SELECT RAISE(ABORT, 'audit_write_failed');
             END`,
        );
        assert.throws(
            () =>
                insertApproval(
                    fixture.sqlite,
                    "request-one",
                    "rejected",
                    "Chưa đủ nhu cầu vận hành.",
                ),
            /audit_write_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM admin_approval_records
                     WHERE request_id = 'request-one'`,
                )
                .get().count,
            0,
        );
        fixture.sqlite.exec("DROP TRIGGER test_fail_approval_audit");

        const pending = await listPendingGrantRequests(
            fixture.d1,
            fixture.superPrincipal,
            TEST_SUPER_ADMIN_PASSWORD,
            stepUpRequest(fixture.superToken),
        );
        assert.deepEqual(
            pending.map((request) => request.id),
            ["request-one"],
        );

        await assert.rejects(
            listPendingGrantRequests(
                fixture.d1,
                fixture.superPrincipal,
                "incorrect-password",
                stepUpRequest(fixture.superToken),
            ),
            (error) => error instanceof StepUpAuthenticationError,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM security_audit_logs
                     WHERE event_type = 'admin_step_up_failed'
                       AND user_id = 'super'`,
                )
                .get().count,
            1,
        );

        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_step_up_audit
             BEFORE INSERT ON security_audit_logs
             WHEN NEW.event_type = 'admin_step_up_succeeded'
             BEGIN
                SELECT RAISE(ABORT, 'step_up_audit_write_failed');
             END`,
        );
        await assert.rejects(
            decideGrantRequest(
                fixture.d1,
                fixture.superPrincipal,
                "local",
                "request-one",
                "rejected",
                "Chưa đủ nhu cầu vận hành.",
                TEST_SUPER_ADMIN_PASSWORD,
                stepUpRequest(fixture.superToken),
            ),
            /step_up_audit_write_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT status
                     FROM admin_grant_requests
                     WHERE id = 'request-one'`,
                )
                .get().status,
            "pending",
        );
        fixture.sqlite.exec("DROP TRIGGER test_fail_step_up_audit");

        await decideGrantRequest(
            fixture.d1,
            fixture.superPrincipal,
            "local",
            "request-one",
            "rejected",
            "Chưa đủ nhu cầu vận hành.",
            TEST_SUPER_ADMIN_PASSWORD,
            stepUpRequest(fixture.superToken),
        );

        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE action_code = 'admin.grant_request.rejected'`,
                )
                .get().count,
            1,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT status
                     FROM admin_grant_requests
                     WHERE id = 'request-one'`,
                )
                .get().status,
            "rejected",
        );
    } finally {
        fixture.close();
    }
});

test("Super Admin lock revokes the role and unlocking does not restore it", async () => {
    const fixture = await createAdminFixture();

    try {
        insertUser(fixture.sqlite, "second-super");
        assert.throws(
            () =>
                fixture.sqlite.prepare(
                    `INSERT INTO user_roles (
                        id, user_id, role_id, granted_by, status
                     ) VALUES (
                        'second-super-role', 'second-super',
                        'role_super_admin', NULL, 'active'
                     )`,
                ).run(),
            /UNIQUE constraint failed/,
        );

        fixture.sqlite.prepare(
            `UPDATE users SET status = 'locked' WHERE id = 'super'`,
        ).run();
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT status
                     FROM user_roles
                     WHERE user_id = 'super'
                       AND role_id = 'role_super_admin'`,
                )
                .get().status,
            "revoked",
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE target_user_id = 'super'
                       AND action_code = 'admin.account_access.invalidated'`,
                )
                .get().count,
            1,
        );

        fixture.sqlite.prepare(
            `UPDATE users SET status = 'active' WHERE id = 'super'`,
        ).run();
        const principal = await authenticatedPrincipal(
            fixture.d1,
            "super",
            "session-super",
        );
        assert.equal(principal.isSuperAdmin, false);
    } finally {
        fixture.close();
    }
});

test("scoped grant replacement, revocation and account suspension take effect immediately", async () => {
    const originalAvailability =
        PERMISSION_REGISTRY["members.read"].availability;
    PERMISSION_REGISTRY["members.read"].availability = "enabled";
    const fixture = await createAdminFixture();

    try {
        fixture.sqlite.prepare(
            `UPDATE permission_catalog
             SET availability = 'enabled'
             WHERE permission_code = 'members.read'`,
        ).run();

        const superAdminNomination = await createGrantRequest(
            fixture.d1,
            fixture.superPrincipal,
            "local",
            {
                targetUserId: "admin",
                permissionCode: "members.read",
                scopeType: "user",
                scopeId: "member-b",
                expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
                reason: "Đề cử quyền đọc theo phạm vi cụ thể.",
            },
        );
        assert.equal(superAdminNomination.status, "pending");
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT requested_by_user_id
                     FROM admin_grant_requests
                     WHERE id = ?`,
                )
                .get(superAdminNomination.id).requested_by_user_id,
            "super",
        );

        const firstRequest = await createGrantRequest(
            fixture.d1,
            fixture.adminPrincipal,
            "local",
            {
                targetUserId: "admin",
                permissionCode: "members.read",
                scopeType: "user",
                scopeId: "member-a",
                expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
                reason: "Đọc hồ sơ theo phạm vi được giao.",
            },
        );
        await decideGrantRequest(
            fixture.d1,
            fixture.superPrincipal,
            "local",
            firstRequest.id,
            "approved",
            "Phê duyệt quyền phạm vi hẹp.",
            TEST_SUPER_ADMIN_PASSWORD,
            stepUpRequest(fixture.superToken),
        );

        let principal = await authenticatedPrincipal(
            fixture.d1,
            "admin",
            "session-admin",
        );
        assert.equal(principal.isAdmin, true);
        assert.equal(
            await hasPermission(
                fixture.d1,
                principal,
                "members.read",
                { type: "user", id: "member-a" },
            ),
            true,
        );
        assert.equal(
            await hasPermission(
                fixture.d1,
                principal,
                "members.read",
                { type: "user", id: "member-b" },
            ),
            false,
        );

        const predicate = createResourcePermissionPredicate(
            principal.userId,
            "members.read",
            "user",
        );
        const visibleMember = (memberId) =>
            fixture.d1
                .prepare(
                    `SELECT id FROM users
                     WHERE id = ? AND ${predicate.sql}`,
                )
                .bind(memberId, ...predicate.bindings)
                .first();
        assert.ok(await visibleMember("member-a"));
        assert.equal(await visibleMember("member-b"), null);

        const replacementRequest = await createGrantRequest(
            fixture.d1,
            principal,
            "local",
            {
                targetUserId: "admin",
                permissionCode: "members.read",
                scopeType: "user",
                scopeId: "member-a",
                expiresAt: new Date(Date.now() + 2 * 60 * 60_000).toISOString(),
                reason: "Gia hạn quyền trong cùng phạm vi.",
            },
        );
        await decideGrantRequest(
            fixture.d1,
            fixture.superPrincipal,
            "local",
            replacementRequest.id,
            "approved",
            "Phê duyệt thay thế grant cũ.",
            TEST_SUPER_ADMIN_PASSWORD,
            stepUpRequest(fixture.superToken),
        );

        const grants = fixture.sqlite
            .prepare(
                `SELECT status
                 FROM admin_permission_grants
                 WHERE target_user_id = 'admin'
                   AND permission_code = 'members.read'`,
            )
            .all();
        assert.equal(grants.length, 2);
        assert.deepEqual(
            grants.map((grant) => grant.status).sort(),
            ["active", "revoked"],
        );

        const currentGrant = fixture.sqlite
            .prepare(
                `SELECT id
                 FROM admin_permission_grants
                 WHERE target_user_id = 'admin'
                   AND status = 'active'`,
            )
            .get();
        await revokeAdminGrant(
            fixture.d1,
            fixture.superPrincipal,
            "local",
            currentGrant.id,
            "Không còn nhu cầu nghiệp vụ.",
            TEST_SUPER_ADMIN_PASSWORD,
            stepUpRequest(fixture.superToken),
        );
        principal = await authenticatedPrincipal(
            fixture.d1,
            "admin",
            "session-admin",
        );
        assert.equal(
            await hasPermission(
                fixture.d1,
                principal,
                "members.read",
                { type: "user", id: "member-a" },
            ),
            false,
        );

        const newRequest = await createGrantRequest(
            fixture.d1,
            principal,
            "local",
            {
                targetUserId: "admin",
                permissionCode: "members.read",
                scopeType: "user",
                scopeId: "member-a",
                expiresAt: new Date(Date.now() + 2 * 60 * 60_000).toISOString(),
                reason: "Tạo grant mới sau khi thu hồi.",
            },
        );
        await decideGrantRequest(
            fixture.d1,
            fixture.superPrincipal,
            "local",
            newRequest.id,
            "approved",
            "Cấp lại sau khi xem xét.",
            TEST_SUPER_ADMIN_PASSWORD,
            stepUpRequest(fixture.superToken),
        );

        fixture.sqlite.prepare(
            `UPDATE users SET status = 'suspended' WHERE id = 'admin'`,
        ).run();
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT admin_grants_epoch
                     FROM users
                     WHERE id = 'admin'`,
                )
                .get().admin_grants_epoch,
            1,
        );
        assert.equal(
            await getAuthenticatedPrincipal(
                fixture.d1,
                new Request("https://example.test", {
                    headers: { Cookie: "yeupi_session=session-admin" },
                }),
            ),
            null,
        );

        fixture.sqlite.prepare(
            `UPDATE users SET status = 'active' WHERE id = 'admin'`,
        ).run();
        principal = await authenticatedPrincipal(
            fixture.d1,
            "admin",
            "session-admin",
        );
        assert.equal(principal.isAdmin, false);
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE action_code IN (
                        'admin.permission_grant.approved',
                        'admin.permission_grant.revoked',
                        'admin.grant_request.approved'
                     )`,
                )
                .get().count >= 5,
            true,
        );
    } finally {
        PERMISSION_REGISTRY["members.read"].availability =
            originalAvailability;
        fixture.close();
    }
});
