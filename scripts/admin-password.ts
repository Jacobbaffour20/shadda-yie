// Sets the admin password. Only a hash of it is saved, in .env.local, which git ignores.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "../src/lib/password.ts";

const FILE = ".env.local";
const NAME = "ADMIN_PASSWORD_HASH";
const MIN_LENGTH = 12;

// Discards what readline would echo, so the password never shows on screen.
const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
const input = createInterface({
  input: process.stdin,
  output: silent,
  terminal: Boolean(process.stdin.isTTY),
});
input.on("SIGINT", () => {
  console.log("\nCancelled. Nothing was changed.");
  process.exit(1);
});
const lines = input[Symbol.asyncIterator]();

const ask = async (question: string) => {
  process.stdout.write(question);
  const { value } = await lines.next();
  process.stdout.write("\n");
  return String(value ?? "");
};

const fail = (message: string): never => {
  console.error(`${message} Nothing was changed.`);
  process.exit(1);
};

console.log("Choose the admin password. It won't show as you type.");
const password = await ask(`New password (at least ${MIN_LENGTH} characters): `);
if (password.length < MIN_LENGTH) fail("That password is too short.");
if ((await ask("Type it again: ")) !== password) fail("The passwords don't match.");
input.close();

const kept = (existsSync(FILE) ? readFileSync(FILE, "utf8") : "")
  .split(/\r?\n/)
  .filter((line) => line && !line.startsWith(`${NAME}=`));
writeFileSync(FILE, [...kept, `${NAME}=${await hashPassword(password)}`, ""].join("\n"));
console.log("Password saved. Log in at /admin. Anyone already logged in has been logged out.");
