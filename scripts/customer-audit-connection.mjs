// Construct explicit pg fields. Query parameters must never override the host,
// credentials or TLS settings chosen for a read-only audit.
export function auditConnection(target, connection, projectRef) {
  let url;
  try {
    url = new URL(connection);
  } catch {
    throw new Error("Missing or invalid audit database URL.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error("Expected a PostgreSQL URL.");
  }
  const host = url.hostname.toLowerCase();
  const user = decodeURIComponent(url.username);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(host);
  const direct = host === `db.${projectRef}.supabase.co`;
  const pooled = host.endsWith(".pooler.supabase.com") && user.endsWith(`.${projectRef}`);
  if (target === "ephemeral") {
    if (!local) throw new Error("Ephemeral audits require loopback.");
  } else if (target !== "production" || !projectRef || !(direct || pooled)) {
    throw new Error("Unrecognized audit target or project.");
  }
  const database = decodeURIComponent(url.pathname.slice(1));
  if (!database || !user) throw new Error("The audit URL must name a database and user.");
  return {
    host: host === "[::1]" ? "::1" : host,
    port: Number(url.port || 5432),
    database,
    user,
    password: decodeURIComponent(url.password),
    ssl: local ? false : { rejectUnauthorized: true },
    connectionTimeoutMillis: 10_000,
  };
}
