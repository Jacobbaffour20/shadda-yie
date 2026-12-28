import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

const folder = mkdtempSync(path.join(tmpdir(), "shadda-yie-test-"));
after(() => rmSync(folder, { recursive: true, force: true }));

/** Claims the database in a separate program, the way a second server would. */
const claim = (settings: Record<string, string>) => {
  const code = `import { claimDatabase, dataDir } from ${JSON.stringify(new URL("./location.ts", import.meta.url).href)};
    claimDatabase(); console.log(dataDir);`;
  const env = { ...process.env, ...settings };
  return spawnSync(process.execPath, ["--input-type=module", "-e", code], { env, encoding: "utf8" });
};

test("a second program can't open the local database", () => {
  writeFileSync(path.join(folder, "in-use.lock"), String(process.pid));
  assert.match(claim({ SHADDA_DB_DIR: folder }).stderr, /already in use/);
});

test("on Railway, a lock left by a crash doesn't stop the shop", () => {
  writeFileSync(path.join(folder, "in-use.lock"), String(process.pid));
  const result = claim({ RAILWAY_ENVIRONMENT_ID: "test", RAILWAY_VOLUME_MOUNT_PATH: folder });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), path.join(folder, "postgres"));
});

test("on Railway, the shop won't run without a volume", () => {
  assert.match(claim({ RAILWAY_ENVIRONMENT_ID: "test" }).stderr, /Attach a volume/);
});
