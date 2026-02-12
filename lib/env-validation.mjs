const REQUIRED_ENV_VARS = [
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "CLERK_JWT_ISSUER_DOMAIN",
  "NEXT_PUBLIC_CONVEX_URL",
];

const OPTIONAL_RECOMMENDED_ENV_VARS = [
  "CLERK_JWT_AUDIENCE",
  "NEXT_PUBLIC_CLERK_JWT_TEMPLATE",
];

function normalizeBase64(base64Value) {
  const normalized = base64Value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4;
  if (padding === 0) return normalized;
  return normalized + "=".repeat(4 - padding);
}

export function decodeClerkPublishableKeyDomain(publishableKey) {
  if (!publishableKey || typeof publishableKey !== "string") return null;
  const segments = publishableKey.split("_");
  if (segments.length < 3) return null;

  const encodedPart = segments.slice(2).join("_");
  if (!encodedPart) return null;

  try {
    const decoded = Buffer.from(normalizeBase64(encodedPart), "base64").toString("utf8");
    if (!decoded) return null;
    return decoded.endsWith("$") ? decoded.slice(0, -1) : decoded;
  } catch {
    return null;
  }
}

export function validateRuntimeEnv(env = process.env) {
  const errors = [];
  const warnings = [];

  for (const envVar of REQUIRED_ENV_VARS) {
    const value = env[envVar];
    if (!value) {
      errors.push(`Missing required environment variable: ${envVar}`);
      continue;
    }
    if (value.includes("your_key_here") || value.includes("REPLACE_WITH_YOUR")) {
      errors.push(`Placeholder value detected for: ${envVar}`);
    }
  }

  for (const envVar of OPTIONAL_RECOMMENDED_ENV_VARS) {
    if (!env[envVar]) {
      warnings.push(`Recommended environment variable is missing: ${envVar}`);
    }
  }

  const clerkPublishableKey = env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (clerkPublishableKey) {
    if (!/^pk_(test|live)_[A-Za-z0-9_-]+$/.test(clerkPublishableKey)) {
      errors.push("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY must match pk_test_* or pk_live_* format");
    }
  }

  const clerkSecretKey = env.CLERK_SECRET_KEY;
  if (clerkSecretKey) {
    if (!/^sk_(test|live)_[A-Za-z0-9]+$/.test(clerkSecretKey)) {
      errors.push("CLERK_SECRET_KEY must match sk_test_* or sk_live_* format");
    }
  }

  if (clerkPublishableKey && clerkSecretKey) {
    const publishableIsTest = clerkPublishableKey.startsWith("pk_test_");
    const secretIsTest = clerkSecretKey.startsWith("sk_test_");
    if (publishableIsTest !== secretIsTest) {
      errors.push(
        "Clerk environment mismatch: NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY must both be test or both be live"
      );
    }
    const isProductionMode = env.NODE_ENV === "production";
    const isDeploymentProduction =
      env.VERCEL_ENV === "production" ||
      env.CARBONCOMPLY_ENV === "production" ||
      (env.CI === "true" && env.ALLOW_TEST_AUTH_KEYS_IN_CI !== "true");
    const allowTestKeysInProduction = env.ALLOW_TEST_AUTH_KEYS_IN_PRODUCTION === "true";

    if (isProductionMode && publishableIsTest && isDeploymentProduction) {
      if (allowTestKeysInProduction) {
        warnings.push(
          "ALLOW_TEST_AUTH_KEYS_IN_PRODUCTION=true is set; permitting Clerk test keys for this deployment"
        );
      } else {
        errors.push(
          "Production deployment cannot use Clerk test keys (set live keys or set ALLOW_TEST_AUTH_KEYS_IN_PRODUCTION=true temporarily)"
        );
      }
    } else if (isProductionMode && publishableIsTest) {
      warnings.push(
        "Using Clerk test keys in production mode build (allowed for local validation only)"
      );
    }
  }

  const clerkIssuerDomain = env.CLERK_JWT_ISSUER_DOMAIN;
  if (clerkIssuerDomain) {
    let issuerHost = null;
    try {
      const issuerUrl = new URL(clerkIssuerDomain);
      if (issuerUrl.protocol !== "https:") {
        errors.push("CLERK_JWT_ISSUER_DOMAIN must use https://");
      }
      issuerHost = issuerUrl.hostname;
      if (!issuerHost.includes(".clerk.accounts.dev") && !issuerHost.includes(".clerk.com")) {
        warnings.push("CLERK_JWT_ISSUER_DOMAIN does not look like a standard Clerk domain");
      }
    } catch {
      errors.push("CLERK_JWT_ISSUER_DOMAIN must be a valid URL");
    }

    const publishableDomain = decodeClerkPublishableKeyDomain(clerkPublishableKey);
    if (clerkPublishableKey && !publishableDomain) {
      errors.push("Unable to decode Clerk publishable key domain");
    }
    if (issuerHost && publishableDomain && issuerHost !== publishableDomain) {
      errors.push(
        `Clerk domain mismatch: publishable key domain (${publishableDomain}) does not match CLERK_JWT_ISSUER_DOMAIN (${issuerHost})`
      );
    }
  }

  const convexUrl = env.NEXT_PUBLIC_CONVEX_URL;
  if (convexUrl) {
    try {
      const convexHost = new URL(convexUrl).hostname;
      const isConvexCloudHost = convexHost.includes(".convex.cloud");
      const isConvexSiteHost = convexHost.includes(".convex.site");
      const isDeploymentProduction =
        env.VERCEL_ENV === "production" ||
        env.CARBONCOMPLY_ENV === "production" ||
        env.CI === "true";

      if (isConvexSiteHost) {
        errors.push(
          "NEXT_PUBLIC_CONVEX_URL must be a Convex client URL (*.convex.cloud). *.convex.site URLs are for HTTP Actions, not the browser client."
        );
      } else if (!isConvexCloudHost && isDeploymentProduction) {
        errors.push(
          "NEXT_PUBLIC_CONVEX_URL must point to a Convex client deployment host (*.convex.cloud) in deployment environments"
        );
      } else if (!isConvexCloudHost) {
        warnings.push("NEXT_PUBLIC_CONVEX_URL does not look like a Convex cloud endpoint");
      }
    } catch {
      errors.push("NEXT_PUBLIC_CONVEX_URL must be a valid URL");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function assertRuntimeEnv(env = process.env) {
  const validation = validateRuntimeEnv(env);
  if (!validation.valid) {
    const details = validation.errors.map((error) => `- ${error}`).join("\n");
    throw new Error(`Environment validation failed:\n${details}`);
  }
  return validation;
}
