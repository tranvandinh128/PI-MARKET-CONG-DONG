// Node-only test shim. Production Cloudflare Workers uses its native binding.
export const env = new Proxy({}, {
    get(_target, property) {
        return typeof property === "string" ? process.env[property] : undefined;
    },
});
