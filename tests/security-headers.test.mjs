import test from "node:test";
import assert from "node:assert/strict";
import {
  buildContentSecurityPolicy,
  securityHeaders,
} from "../lib/security-headers.mjs";

test("Content Security Policy includes worker-src for Clerk auth workers", () => {
  const csp = buildContentSecurityPolicy();
  assert.match(csp, /worker-src 'self' blob:/);
});

test("Content Security Policy allows Clerk websocket sync connections", () => {
  const csp = buildContentSecurityPolicy();
  assert.match(csp, /connect-src .*wss:\/\/\*\.clerk\.accounts\.dev/);
});

test("Content Security Policy allows Clerk CAPTCHA resources", () => {
  const csp = buildContentSecurityPolicy();
  assert.match(csp, /script-src .*https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /frame-src .*https:\/\/challenges\.cloudflare\.com/);
});

test("security headers include CSP and baseline hardening headers", () => {
  const keys = new Set(securityHeaders.map((header) => header.key));
  assert.ok(keys.has("Content-Security-Policy"));
  assert.ok(keys.has("Strict-Transport-Security"));
  assert.ok(keys.has("X-Content-Type-Options"));
});
