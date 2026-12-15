// Local inventory only. Print flags without exposing their values.
const bool = (v: string | undefined) => Boolean(v?.trim());

const supabase = bool(process.env.NEXT_PUBLIC_SUPABASE_URL) && bool(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const database = bool(process.env.DATABASE_URL);
const seedOverride = process.env.ALLOW_FOUNDATION_SEED === "true";
const healthDetails = process.env.HEALTH_DETAILS_ENABLED === "true";

console.log("TAKATAK V1 local configuration inventory");
console.log("Supabase URL and public key present", supabase);
console.log("Database URL present", database);
console.log("Foundation seed override", seedOverride, seedOverride ? "⚠ never on a customer DB" : "");
console.log("Health details enabled", healthDetails);
console.log("");
console.log("No network checks performed. Exit 0 means this inventory ran.");
console.log("Review exact-commit CI, staging, migration history and rollback evidence in docs/DEPLOYMENT.md.");
console.log("For public readiness use node scripts/ops/live-readiness.mjs --origin https://takatak.ca --expect-sha <reviewed-sha>");
console.log("Verify authenticated tenant isolation and provider delivery separately.");
