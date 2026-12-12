import { rootCertificates } from "node:tls";
import pg from "pg";
import { readFile } from "node:fs/promises";

if (process.env.VERCEL_ENV !== "production" || !process.env.POSTGRES_URL) process.exit(0);

const url = new URL(process.env.POSTGRES_URL);
url.search = "";
const client = new pg.Client({
  connectionString: url.href,
  ssl: { rejectUnauthorized: true, ca: [...rootCertificates, await readFile(new URL("./supabase-ca.crt",import.meta.url),"utf8")] },
  connectionTimeoutMillis: 15000
});
let stage = "connection";
try {
  await client.connect();
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(90214423)");
  stage = "migration ledger";
  await client.query("create schema if not exists before_internal");
  await client.query("create table if not exists before_internal.migrations(name text primary key, installed_at timestamptz default now())");
  for (const file of ["001_before", "seed", "002_delivery", "cron", "003_ai"]) {
    stage = file;
    if ((await client.query("select 1 from before_internal.migrations where name=$1", [file])).rowCount) continue;
    const sql = await readFile(new URL("../../db/" + file + ".sql", import.meta.url), "utf8");
    if (file === "cron") await client.query("create extension if not exists pg_cron");
    await client.query(sql);
    await client.query("insert into before_internal.migrations(name) values($1)", [file]);
  }
  await client.query("commit");
  console.log("Before migrations verified");
} catch (error) {
  // Database errors can include connection details. Only report known-safe fields.
  console.error("Migration failed", stage, /^[A-Z0-9_]+$/.test(error.code) ? error.code : "unknown", Number(error.position)||0);
  process.exitCode = 1;
} finally {
  await client.end();
}
