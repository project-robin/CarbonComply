const CONVEX_WRAPPER_PATTERN = /\[CONVEX [^\]]+\]\s*\[Request ID:[^\]]+\]\s*Server Error\s*/i;
const CONVEX_STACK_PATTERN = /\s+at handler[\s\S]*$/i;
const CALLED_BY_CLIENT_PATTERN = /\s+Called by client\s*$/i;
const UNCAUGHT_ERROR_PATTERN = /Uncaught Error:\s*([\s\S]+)$/i;

const KNOWN_ERROR_MAPPINGS = [
  {
    pattern: /maximum\s+\d+\s+facilities\s+allowed\s+on\s+your\s+plan/i,
    message: "You have reached your facility limit for this plan. Upgrade to add more facilities.",
  },
  {
    pattern: /cannot delete facility with linked activity data/i,
    message: "Delete linked activity data before deleting this facility.",
  },
  {
    pattern: /not authenticated/i,
    message: "Your session expired. Sign in again to continue.",
  },
  {
    pattern: /not authorized/i,
    message: "You are not authorized to perform this action.",
  },
  {
    pattern: /user not found/i,
    message: "Account setup is incomplete. Refresh and try again.",
  },
];

function normalizeRawMessage(input) {
  if (typeof input !== "string") return "";

  let message = input.trim();
  const uncaughtMatch = message.match(UNCAUGHT_ERROR_PATTERN);
  if (uncaughtMatch?.[1]) {
    message = uncaughtMatch[1].trim();
  }

  message = message.replace(CONVEX_WRAPPER_PATTERN, "").trim();
  message = message.replace(CALLED_BY_CLIENT_PATTERN, "").trim();
  message = message.replace(CONVEX_STACK_PATTERN, "").trim();

  return message;
}

function leaksImplementationDetails(input) {
  if (typeof input !== "string") return false;
  return (
    /\[CONVEX/i.test(input) ||
    /Request ID:/i.test(input) ||
    /Server Error/i.test(input) ||
    /at handler/i.test(input) ||
    /\.\.\/convex\//i.test(input)
  );
}

export function getUserFacingErrorMessage(error, fallbackMessage = "Something went wrong. Please try again.") {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : error === null || error === undefined
          ? ""
          : String(error);

  if (!rawMessage) {
    return fallbackMessage;
  }

  const normalizedMessage = normalizeRawMessage(rawMessage);
  if (!normalizedMessage) {
    return fallbackMessage;
  }

  for (const mapping of KNOWN_ERROR_MAPPINGS) {
    if (mapping.pattern.test(normalizedMessage)) {
      return mapping.message;
    }
  }

  if (leaksImplementationDetails(rawMessage) || leaksImplementationDetails(normalizedMessage)) {
    return fallbackMessage;
  }

  return normalizedMessage;
}

