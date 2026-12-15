"use strict";

// Passenger only. Preserve the legacy host's explicit trust-store exception,
// but never silently turn off verification for a new deployment.
function configurePassengerDatabase(env) {
  const legacy = env.PGSSL_REJECT_UNAUTHORIZED === "false";
  const mode = legacy ? "no-verify" : "verify-full";
  env.PGSSL_REJECT_UNAUTHORIZED = legacy ? "false" : "true";
  for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
    if (!env[name]) continue;
    let url;
    try {
      url = new URL(env[name]);
      if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname) {
        throw new Error();
      }
    } catch {
      throw new Error("Invalid PostgreSQL connection in " + name);
    }
    url.searchParams.set("sslmode", mode);
    env[name] = url.href;
  }
}

module.exports = { configurePassengerDatabase };
