import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const db = new PGlite({ extensions: { vector } });
const a = "11111111-1111-1111-1111-111111111111",
  b = "22222222-2222-2222-2222-222222222222";
await db.exec(`create schema auth;create schema storage;create schema extensions;create role authenticated;create role anon;create role service_role;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
insert into auth.users(id) values('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$select current_setting('app.uid')::uuid$$;
grant usage on schema auth to authenticated;
create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;`);
for (const file of ["001_before","002_delivery", "seed"])
  await db.exec(readFileSync("../db/" + file + ".sql", "utf8"));
await db.exec(
  `set role authenticated;set app.uid='${a}'; insert into workspaces values('${a}','{"name":"A","assets":[{"id":"1","name":"A"}],"tasks":[{"id":"t","asset":"1","name":"test","date":"2026-12-12","every":1}],"logs":[{"id":"l","asset":"1","cost":10,"doc":"A"}]}')`,
);
assert.equal((await db.query("select * from assets")).rows.length, 1);
await assert.rejects(db.query("select * from pending_delivery()"),/permission denied/);
await db.exec(`set app.uid='${b}'`);
for (const table of [
  "workspaces",
  "assets",
  "documents",
  "spending",
  "schedules",
  "profiles",
])
  assert.equal((await db.query("select * from " + table)).rows.length, 0);
await assert.rejects(
  db.exec(`insert into workspaces values('${a}','{}')`),
  /row-level security/,
);
await assert.rejects(db.query("select * from pending_delivery()"),/permission denied/);
await db.exec(`select delete_self();set app.uid='${a}'`);
assert.equal((await db.query("select * from workspaces")).rows.length, 1);
await db.exec("select delete_self()");
assert.equal((await db.query("select * from assets")).rows.length, 0);
console.log("Owner isolation and cascade passed");
await db.close();
