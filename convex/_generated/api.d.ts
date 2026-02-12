/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activityData from "../activityData.js";
import type * as auditTrail from "../auditTrail.js";
import type * as emissionFactors from "../emissionFactors.js";
import type * as facilities from "../facilities.js";
import type * as inputValidation from "../inputValidation.js";
import type * as organizations from "../organizations.js";
import type * as rateLimit from "../rateLimit.js";
import type * as reconciliation from "../reconciliation.js";
import type * as reportTraceability from "../reportTraceability.js";
import type * as reportUtils from "../reportUtils.js";
import type * as reports from "../reports.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activityData: typeof activityData;
  auditTrail: typeof auditTrail;
  emissionFactors: typeof emissionFactors;
  facilities: typeof facilities;
  inputValidation: typeof inputValidation;
  organizations: typeof organizations;
  rateLimit: typeof rateLimit;
  reconciliation: typeof reconciliation;
  reportTraceability: typeof reportTraceability;
  reportUtils: typeof reportUtils;
  reports: typeof reports;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
