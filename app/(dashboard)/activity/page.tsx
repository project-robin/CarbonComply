"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api, useConvexAuth, useQuery } from "@/components/convex-provider";
import {
  Activity,
  AlertCircle,
  Fuel,
  Loader2,
  Package,
  Trash2,
  Truck,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { AddActivityDialog } from "@/components/activity/add-activity-dialog";
import { ActivityActions } from "@/components/activity/activity-actions";
import type { Id } from "@/convex/_generated/dataModel";

type ActivityType = "electricity" | "fuel" | "material" | "transport" | "waste" | "process";
type ActivityScope = "scope1" | "scope2" | "scope3";

type ActivityListItem = {
  _id: Id<"activityData">;
  type: ActivityType;
  subType: string;
  description?: string;
  quantity: number;
  unit: string;
  calculatedEmissions: number;
  scope: ActivityScope;
};

type FacilityListItem = {
  _id: Id<"facilities">;
  name: string;
};

const activityIcons: Record<ActivityType, LucideIcon> = {
  electricity: Zap,
  fuel: Fuel,
  material: Package,
  transport: Truck,
  waste: Trash2,
  process: Activity,
};

const scopeColors: Record<ActivityScope, string> = {
  scope1: "bg-red-50 text-red-600",
  scope2: "bg-blue-50 text-blue-600",
  scope3: "bg-amber-50 text-amber-600",
};

export default function ActivityPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const facilities = useQuery(api.facilities.list, isAuthenticated ? {} : "skip") as
    | FacilityListItem[]
    | null
    | undefined;
  const activities = useQuery(api.activityData.list, isAuthenticated ? {} : "skip") as
    | ActivityListItem[]
    | null
    | undefined;
  const hasFacilities = Array.isArray(facilities) && facilities.length > 0;

  if (isAuthLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Activity Data</h1>
            <p className="text-slate-600">Record energy and fuel consumption</p>
          </div>
        </div>
        <Card>
          <CardContent className="py-8">
            <div className="flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
            <p className="text-center text-sm text-slate-500 mt-2">Authenticating...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated && !isAuthLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Activity Data</h1>
            <p className="text-slate-600">Record energy and fuel consumption</p>
          </div>
        </div>
        <Card>
          <CardContent className="py-8">
            <div className="flex flex-col items-center gap-2 text-red-600">
              <AlertCircle className="h-8 w-8" />
              <p className="text-center">Not authenticated. Please sign in.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Activity Data</h1>
          <p className="text-slate-600">Record monthly consumption and operational data for calculations</p>
        </div>
        <AddActivityDialog />
      </div>

      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <h2 className="font-semibold text-blue-900">What to enter and why</h2>
          <p className="mt-2 text-sm text-blue-800">
            Enter data from source documents such as electricity bills, fuel invoices, transport
            logs, and material purchase records. This ensures your emission totals are audit-ready.
          </p>
          <p className="mt-2 text-sm text-blue-800">
            Recommended: use one activity row per source type per month to keep the audit trail clear.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activities</CardTitle>
          <CardDescription>Emission calculations with official factors</CardDescription>
        </CardHeader>
        <CardContent>
          {facilities === undefined || activities === undefined ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
          ) : facilities === null ? (
            <div className="flex flex-col items-center gap-2 py-8 text-red-600">
              <AlertCircle className="h-8 w-8" />
              <p className="text-center">Failed to load facilities. Please refresh this page.</p>
            </div>
          ) : !hasFacilities ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
              <h3 className="font-semibold text-amber-900">Add a facility before activity data</h3>
              <p className="mt-2 text-sm text-amber-800">
                Activity rows must be mapped to a facility for calculations and exports.
              </p>
              <Link
                href="/facilities"
                className="mt-4 inline-flex text-sm font-medium text-amber-900 underline underline-offset-2"
              >
                Go to Facilities setup
              </Link>
            </div>
          ) : activities === null ? (
            <div className="flex flex-col items-center gap-2 py-8 text-red-600">
              <AlertCircle className="h-8 w-8" />
              <p className="text-center">Failed to load activities. Please try refreshing the page.</p>
            </div>
          ) : activities.length === 0 ? (
            <div className="rounded-lg border border-dashed border-emerald-300 bg-emerald-50/40 p-5">
              <h3 className="font-semibold text-emerald-900">No activity entries yet</h3>
              <p className="mt-2 text-sm text-emerald-800">
                Add your first monthly activity to start emission calculations.
              </p>
              <p className="mt-1 text-sm text-emerald-800">
                Start with electricity consumption for the current month, then add fuel/material rows.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => {
                const Icon = activityIcons[activity.type] || Activity;
                return (
                  <div
                    key={activity._id}
                    className="flex items-center p-4 border rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center mr-4">
                      <Icon className="h-5 w-5 text-slate-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900">
                          {activity.description || activity.subType}
                        </p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${scopeColors[activity.scope]}`}>
                          {activity.scope.replace("scope", "Scope ")}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">
                        {activity.quantity.toLocaleString()} {activity.unit}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">
                        {(activity.calculatedEmissions / 1000).toFixed(2)} t CO₂e
                      </p>
                    </div>
                    <ActivityActions activity={activity} />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
