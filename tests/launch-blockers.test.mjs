import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getUserFacingErrorMessage } from "../lib/user-facing-errors.mjs";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("user-facing errors sanitize raw Convex internals and map known cases", () => {
  const rawPlanLimit =
    "[CONVEX M(facilities:create)] [Request ID: abc123] Server Error Uncaught Error: Maximum 5 facilities allowed on your plan at handler (../convex/facilities.ts:80:17) Called by client";

  const rawDeleteConstraint =
    "[CONVEX M(facilities:remove)] [Request ID: abc124] Server Error Uncaught Error: Cannot delete facility with linked activity data. Delete activities first. at handler (../convex/facilities.ts:214:25) Called by client";

  const rawUnhandled =
    "[CONVEX M(reports:generate)] [Request ID: abc125] Server Error Uncaught Error: Something exploded at handler (../convex/reports.ts:1:1) Called by client";

  assert.equal(
    getUserFacingErrorMessage(rawPlanLimit),
    "You have reached your facility limit for this plan. Upgrade to add more facilities."
  );
  assert.equal(
    getUserFacingErrorMessage(rawDeleteConstraint),
    "Delete linked activity data before deleting this facility."
  );
  assert.equal(
    getUserFacingErrorMessage(rawUnhandled, "Failed to complete request."),
    "Failed to complete request."
  );
  assert.equal(
    getUserFacingErrorMessage(new Error("Invalid reporting period"), "Fallback"),
    "Invalid reporting period"
  );
});

test("critical UI flows use shared user-facing error sanitizer", () => {
  const files = [
    "components/facilities/add-facility-dialog.tsx",
    "components/facilities/facility-actions.tsx",
    "components/activity/add-activity-dialog.tsx",
    "components/activity/activity-actions.tsx",
    "components/user-initializer.tsx",
    "app/(dashboard)/settings/page.tsx",
    "app/(dashboard)/reports/page.tsx",
    "app/error.tsx",
  ];

  for (const file of files) {
    const source = readFile(file);
    assert.equal(
      source.includes("getUserFacingErrorMessage"),
      true,
      `Expected sanitizer usage in ${file}`
    );
  }
});

test("report export uses traceable facility fallback instead of 'Unknown'", () => {
  const source = readFile("convex/reports.ts");
  assert.equal(source.includes("buildExportActivities"), true);
  assert.equal(source.includes("Archived Facility ("), true);
  assert.equal(source.includes("dataQuality"), true);
  assert.equal(source.includes('facility: data.facilities.find((f) => f._id === a.facilityId)?.name || "Unknown"'), false);
});

