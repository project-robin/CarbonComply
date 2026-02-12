import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readFile(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

test("root layout uses local/system fonts instead of next/font/google", () => {
  const layoutSource = readFile("app/layout.tsx");
  assert.equal(layoutSource.includes("next/font/google"), false);
  assert.equal(layoutSource.includes("Inter("), false);
});

test("critical paths do not reintroduce explicit any typing", () => {
  const criticalFiles = [
    "app/(dashboard)/activity/page.tsx",
    "app/(dashboard)/dashboard/page.tsx",
    "app/(dashboard)/facilities/page.tsx",
    "components/activity/activity-actions.tsx",
    "components/activity/add-activity-dialog.tsx",
    "components/facilities/facility-actions.tsx",
    "components/facilities/add-facility-dialog.tsx",
    "components/user-initializer.tsx",
    "convex/activityData.ts",
    "convex/reports.ts",
  ];

  for (const file of criticalFiles) {
    const source = readFile(file);
    assert.equal(source.includes(": any"), false, `Found ': any' in ${file}`);
    assert.equal(source.includes("as any"), false, `Found 'as any' in ${file}`);
  }
});

test("setState-in-effect lint regressions stay removed in key client flows", () => {
  const activityPageSource = readFile("app/(dashboard)/activity/page.tsx");
  const userInitializerSource = readFile("components/user-initializer.tsx");

  assert.equal(activityPageSource.includes("useEffect(() =>"), false);
  assert.equal(userInitializerSource.includes("setIsInitializing("), false);
});
