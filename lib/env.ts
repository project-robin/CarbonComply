import {
  assertRuntimeEnv,
  validateRuntimeEnv,
  decodeClerkPublishableKeyDomain,
} from "./env-validation.mjs";

export interface EnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateEnv(): EnvValidationResult {
  return validateRuntimeEnv(process.env);
}

export function validateConvexEnv(): EnvValidationResult {
  return validateRuntimeEnv(process.env);
}

export function assertEnvIsValid(): EnvValidationResult {
  return assertRuntimeEnv(process.env);
}

export function getClerkPublishableDomain(): string | null {
  return decodeClerkPublishableKeyDomain(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
}

export function getEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}

export function getOptionalEnvVar(name: string, defaultValue: string = ''): string {
  return process.env[name] || defaultValue;
}
