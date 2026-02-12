import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("landing page redirects authenticated users to dashboard", () => {
  const source = readFile("app/page.tsx");
  assert.equal(source.includes("await auth()"), true);
  assert.equal(source.includes('redirect("/dashboard")'), true);
});

test("auth pages define dashboard fallback redirects", () => {
  const signInSource = readFile("app/(auth)/sign-in/[[...sign-in]]/page.tsx");
  const signUpSource = readFile("app/(auth)/sign-up/[[...sign-up]]/page.tsx");

  assert.equal(signInSource.includes('fallbackRedirectUrl="/dashboard"'), true);
  assert.equal(signUpSource.includes('fallbackRedirectUrl="/dashboard"'), true);
});
