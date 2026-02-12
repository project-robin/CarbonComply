import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeClerkPublishableKeyDomain,
  validateRuntimeEnv,
} from "../lib/env-validation.mjs";

const BASE_ENV = {
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
    "pk_test_ZGFybGluZy1qYXZlbGluLTIuY2xlcmsuYWNjb3VudHMuZGV2JA",
  CLERK_SECRET_KEY: "sk_test_demo",
  CLERK_JWT_ISSUER_DOMAIN: "https://darling-javelin-2.clerk.accounts.dev",
  NEXT_PUBLIC_CONVEX_URL: "https://example.convex.cloud",
  NODE_ENV: "development",
};

test("decodeClerkPublishableKeyDomain decodes publishable key host", () => {
  const domain = decodeClerkPublishableKeyDomain(BASE_ENV.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  assert.equal(domain, "darling-javelin-2.clerk.accounts.dev");
});

test("validateRuntimeEnv passes for consistent env", () => {
  const result = validateRuntimeEnv(BASE_ENV);
  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
});

test("validateRuntimeEnv fails when publishable/secret environments mismatch", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "publishable_key_mismatch_fixture",
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("Clerk environment mismatch")));
});

test("validateRuntimeEnv fails when issuer domain mismatches publishable key domain", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    CLERK_JWT_ISSUER_DOMAIN: "https://smashing-whippet-94.clerk.accounts.dev",
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("Clerk domain mismatch")));
});

test("validateRuntimeEnv allows local production-mode builds with test keys", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    NODE_ENV: "production",
  });
  assert.equal(result.valid, true);
  assert.ok(result.warnings.some((warning) => warning.includes("local validation")));
});

test("validateRuntimeEnv blocks test keys for production deployment contexts", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    NODE_ENV: "production",
    VERCEL_ENV: "production",
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("Production deployment")));
});

test("validateRuntimeEnv allows production deployment with override flag", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    NODE_ENV: "production",
    VERCEL_ENV: "production",
    ALLOW_TEST_AUTH_KEYS_IN_PRODUCTION: "true",
  });
  assert.equal(result.valid, true);
  assert.ok(
    result.warnings.some((warning) =>
      warning.includes("ALLOW_TEST_AUTH_KEYS_IN_PRODUCTION=true")
    )
  );
});

test("validateRuntimeEnv blocks non-convex host for deployment environments", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    VERCEL_ENV: "production",
    NEXT_PUBLIC_CONVEX_URL: "https://darling-javelin-2.clerk.accounts.dev",
    ALLOW_TEST_AUTH_KEYS_IN_PRODUCTION: "true",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("NEXT_PUBLIC_CONVEX_URL must point to a Convex client deployment host")
    )
  );
});

test("validateRuntimeEnv blocks convex.site URL for NEXT_PUBLIC_CONVEX_URL", () => {
  const result = validateRuntimeEnv({
    ...BASE_ENV,
    NEXT_PUBLIC_CONVEX_URL: "https://woozy-viper-568.eu-west-1.convex.site",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("NEXT_PUBLIC_CONVEX_URL must be a Convex client URL")
    )
  );
});
