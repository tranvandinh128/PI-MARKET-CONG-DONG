export type EnvironmentAlias = "local" | "staging" | "production";

export type AuthorizationReadMode = "primary" | "first-primary";

export class GovernanceRuntimeError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "GovernanceRuntimeError";
    }
}

export type AuthorizationDatabase = Pick<D1Database, "prepare">;

export function resolveEnvironmentAlias(
    value: unknown,
): EnvironmentAlias {
    if (
        value === "local" ||
        value === "staging" ||
        value === "production"
    ) {
        return value;
    }

    throw new GovernanceRuntimeError(
        "Governance environment alias is not explicitly configured.",
    );
}

export function resolveAuthorizationReadMode(
    value: unknown,
): AuthorizationReadMode {
    if (value === "primary" || value === "first-primary") {
        return value;
    }

    throw new GovernanceRuntimeError(
        "Authorization read consistency is not explicitly configured.",
    );
}

export function getAuthorizationDatabase(
    db: D1Database,
    readMode: AuthorizationReadMode,
): AuthorizationDatabase {
    if (readMode === "primary") {
        return db;
    }

    if (typeof db.withSession !== "function") {
        throw new GovernanceRuntimeError(
            "This D1 binding does not support the configured Sessions API mode.",
        );
    }

    return db.withSession("first-primary");
}
