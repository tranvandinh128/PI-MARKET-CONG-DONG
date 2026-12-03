
const PBKDF2_ITERATIONS = 100_000;
const LEGACY_PBKDF2_ITERATIONS = 100_000;

const SESSION_COOKIE_NAME = "yeupi_session";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

function bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

function hexToBytes(hex: string): Uint8Array {
    if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
        throw new Error("Invalid hexadecimal data");
    }

    return Uint8Array.from(
        hex.match(/.{2}/g)!.map((byte) => parseInt(byte, 16)),
    );
}

function constantTimeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;

    let result = 0;

    for (let i = 0; i < a.length; i++) {
        result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return result === 0;
}

async function derivePasswordKey(
    password: string,
    salt: Uint8Array,
    iterations: number,
): Promise<ArrayBuffer> {
    const passwordBytes = new TextEncoder().encode(password);

    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        passwordBytes,
        "PBKDF2",
        false,
        ["deriveBits"],
    );

    return crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: salt.buffer as ArrayBuffer,
            iterations,
            hash: "SHA-256",
        },
        keyMaterial,
        256,
    );
}

export async function hashPassword(password: string): Promise<string> {
    const salt = crypto.getRandomValues(new Uint8Array(16));

    const derived = await derivePasswordKey(
        password,
        salt,
        PBKDF2_ITERATIONS,
    );

    return [
        "pbkdf2",
        "sha256",
        PBKDF2_ITERATIONS.toString(),
        bytesToHex(salt),
        bytesToHex(new Uint8Array(derived)),
    ].join("$");
}

export function getPasswordHashIterations(
    storedHash: string,
): number | null {
    try {
        const parts = storedHash.split("$");

        if (parts.length !== 5) return null;

        const [algorithm, hashAlgorithm, iterationString, saltHex, hashHex] =
            parts;

        if (algorithm !== "pbkdf2" || hashAlgorithm !== "sha256") {
            return null;
        }

        const iterations = Number(iterationString);

        if (
            iterations !== LEGACY_PBKDF2_ITERATIONS &&
            iterations !== PBKDF2_ITERATIONS
        ) {
            return null;
        }

        const salt = hexToBytes(saltHex);
        const hash = hexToBytes(hashHex);

        if (salt.length !== 16 || hash.length !== 32) {
            return null;
        }

        return iterations;
    } catch {
        return null;
    }
}

export function needsPasswordRehash(storedHash: string): boolean {
    return getPasswordHashIterations(storedHash) !== PBKDF2_ITERATIONS;
}

export async function verifyPassword(
    password: string,
    storedHash: string,
): Promise<boolean> {
    try {
        const iterations = getPasswordHashIterations(storedHash);

        if (iterations === null) return false;

        const parts = storedHash.split("$");
        const salt = hexToBytes(parts[3]);
        const expectedHash = hexToBytes(parts[4]);

        const derived = await derivePasswordKey(
            password,
            salt,
            iterations,
        );

        const actualHash = bytesToHex(new Uint8Array(derived));

        return constantTimeEqual(
            actualHash,
            parts[4].toLowerCase(),
        );
    } catch {
        return false;
    }
}

export function generateToken(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return bytesToHex(bytes);
}

export async function hashToken(token: string): Promise<string> {
    const data = new TextEncoder().encode(token);

    const digest = await crypto.subtle.digest("SHA-256", data);

    return bytesToHex(new Uint8Array(digest));
}

export function getSessionCookieName(): string {
    return SESSION_COOKIE_NAME;
}

export function getSessionMaxAge(): number {
    return SESSION_MAX_AGE;
}

export function getSessionTokenFromCookie(
    cookieHeader: string | null,
): string | null {
    if (!cookieHeader) return null;

    const cookies = cookieHeader.split(";");

    for (const cookie of cookies) {
        const [name, ...valueParts] = cookie.trim().split("=");

        if (name === SESSION_COOKIE_NAME) {
            return valueParts.join("=") || null;
        }
    }

    return null;
}

export function createSessionCookie(token: string): string {
    return [
        `${SESSION_COOKIE_NAME}=${token}`,
        "Path=/",
        "HttpOnly",
        "Secure",
        "SameSite=Lax",
        `Max-Age=${SESSION_MAX_AGE}`,
    ].join("; ");
}

export function clearSessionCookie(): string {
    return [
        `${SESSION_COOKIE_NAME}=`,
        "Path=/",
        "HttpOnly",
        "Secure",
        "SameSite=Lax",
        "Max-Age=0",
    ].join("; ");
}
