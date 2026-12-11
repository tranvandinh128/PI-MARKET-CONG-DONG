import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === "cloudflare:workers") {
            return {
                url: new URL("./fixtures/cloudflare-workers.mjs", import.meta.url).href,
                shortCircuit: true,
            };
        }

        if (specifier.startsWith("@/")) {
            return nextResolve(
                new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href,
                context,
            );
        }

        if (
            specifier.startsWith("./") &&
            !specifier.endsWith(".ts") &&
            context.parentURL?.includes("/lib/ai/")
        ) {
            return nextResolve(
                new URL(`${specifier}.ts`, context.parentURL).href,
                context,
            );
        }

        return nextResolve(specifier, context);
    },
});

const { canUseAssistant } = await import(
    "../lib/ai/access-control.ts"
);
const { validateAIRequest } = await import(
    "../lib/ai/guard.ts"
);
const { checkAIUsageLimit } = await import(
    "../lib/ai/usage-control.ts"
);
const { isAIEnabledOnServer } = await import(
    "../lib/ai/server-config.ts"
);

test("assistant access requires the exact assistant permission", () => {
    const assistantTypes = ["user", "seller", "admin"];

    for (const assistantType of assistantTypes) {
        const result = canUseAssistant(
            {
                userId: "member-1",
                assistantType,
                permissions: ["ai:*"],
            },
            assistantType,
        );

        assert.equal(result.allowed, false);
        assert.equal(result.code, "ACCESS_DENIED");
    }

    const allowed = canUseAssistant(
        {
            userId: "member-1",
            assistantType: "seller",
            permissions: ["ai:seller"],
        },
        "seller",
    );

    assert.equal(allowed.allowed, true);
    assert.equal(allowed.code, "ACCESS_GRANTED");

    const mismatchedContext = canUseAssistant(
        {
            userId: "member-1",
            assistantType: "user",
            permissions: ["ai:seller"],
        },
        "seller",
    );
    assert.equal(mismatchedContext.allowed, false);
    assert.equal(mismatchedContext.code, "INVALID_AI_CONTEXT");
});

test("AI usage limits reject invalid server snapshots", () => {
    const context = {
        userId: "member-1",
        assistantType: "user",
        permissions: ["ai:user"],
    };

    assert.equal(
        checkAIUsageLimit(context, {
            requestsThisMinute: -1,
            requestsToday: 0,
        }).allowed,
        false,
    );
    assert.equal(
        checkAIUsageLimit(context, {
            requestsThisMinute: 0,
            requestsToday: Number.POSITIVE_INFINITY,
        }).code,
        "AI_USAGE_SNAPSHOT_INVALID",
    );
    assert.equal(
        checkAIUsageLimit(context, undefined).code,
        "AI_USAGE_SNAPSHOT_INVALID",
    );
});

test("user assistant requests enforce the server-side input limit", () => {
    const previousLimit = process.env.AI_MAX_REQUEST_LENGTH;
    process.env.AI_MAX_REQUEST_LENGTH = "100";

    try {
        assert.equal(
            validateAIRequest({
                assistantType: "user",
                message: "a".repeat(100),
            }).allowed,
            true,
        );
        assert.equal(
            validateAIRequest({
                assistantType: "user",
                message: "a".repeat(101),
            }).code,
            "REQUEST_TOO_LONG",
        );
        assert.equal(
            validateAIRequest({
                assistantType: "user",
                message: "   ",
            }).code,
            "EMPTY_MESSAGE",
        );
    } finally {
        if (previousLimit === undefined) {
            delete process.env.AI_MAX_REQUEST_LENGTH;
        } else {
            process.env.AI_MAX_REQUEST_LENGTH = previousLimit;
        }
    }
});

test("user assistant usage limits fail closed at server snapshot boundaries", () => {
    const context = {
        userId: "member-1",
        assistantType: "user",
        permissions: ["ai:user"],
    };

    assert.equal(
        checkAIUsageLimit(context, {
            requestsThisMinute: 9,
            requestsToday: 99,
        }).allowed,
        true,
    );
    assert.equal(
        checkAIUsageLimit(context, {
            requestsThisMinute: 10,
            requestsToday: 0,
        }).code,
        "AI_RATE_LIMIT_EXCEEDED",
    );
    assert.equal(
        checkAIUsageLimit(context, {
            requestsThisMinute: 0,
            requestsToday: 100,
        }).code,
        "AI_DAILY_LIMIT_EXCEEDED",
    );
});

test("AI stays disabled until an actual provider adapter exists", () => {
    const previousEnabled = process.env.AI_ENABLED;
    const previousProvider = process.env.AI_PROVIDER;
    process.env.AI_ENABLED = "true";
    process.env.AI_PROVIDER = "openai";

    try {
        assert.equal(isAIEnabledOnServer(), false);
    } finally {
        if (previousEnabled === undefined) {
            delete process.env.AI_ENABLED;
        } else {
            process.env.AI_ENABLED = previousEnabled;
        }

        if (previousProvider === undefined) {
            delete process.env.AI_PROVIDER;
        } else {
            process.env.AI_PROVIDER = previousProvider;
        }
    }
});
