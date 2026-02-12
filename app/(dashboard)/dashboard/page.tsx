"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api, useConvexAuth, useQuery } from "@/components/convex-provider";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Factory,
  Leaf,
  Loader2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildMonthlyEmissionsSeries,
  getNextRecommendedAction,
  getSetupChecklist,
  getTopEmissionSources,
} from "@/lib/dashboard-utils.mjs";

type OrganizationSummary = {
  maxFacilities: number;
  cbamEnabled: boolean;
};

type FacilitySummary = { _id: string };

type ActivitySummary = {
  period: string;
  calculatedEmissions: number;
};

type CalculationSummary = {
  scope1Total: number;
  scope2Total: number;
  scope3Total: number;
  grandTotal: number;
  totalUncertainty: number;
  bySource?: Record<string, number>;
};

const SCOPE_COLORS = {
  scope1: "#10b981",
  scope2: "#3b82f6",
  scope3: "#f59e0b",
};

export default function DashboardPage() {
  const { isAuthenticated } = useConvexAuth();
  const period = new Date().toISOString().slice(0, 7);

  const org = useQuery(api.organizations.getCurrent, isAuthenticated ? {} : "skip") as
    | OrganizationSummary
    | null
    | undefined;
  const facilities = useQuery(api.facilities.list, isAuthenticated ? {} : "skip") as
    | FacilitySummary[]
    | null
    | undefined;
  const activities = useQuery(api.activityData.list, isAuthenticated ? {} : "skip") as
    | ActivitySummary[]
    | null
    | undefined;
  const calculations = useQuery(
    api.activityData.getCalculations,
    isAuthenticated ? { period } : "skip"
  ) as CalculationSummary | null | undefined;

  const isLoading =
    org === undefined ||
    facilities === undefined ||
    activities === undefined ||
    calculations === undefined;
  const hasError = org === null || facilities === null || activities === null;

  const totalEmissionsKg = calculations?.grandTotal ?? 0;
  const totalUncertaintyKg = calculations?.totalUncertainty ?? 0;
  const uncertaintyPercent =
    totalEmissionsKg > 0 ? ((totalUncertaintyKg / totalEmissionsKg) * 100).toFixed(1) : "0.0";

  const emissionsByScope = [
    {
      name: "Scope 1 (Direct)",
      value: calculations?.scope1Total ?? 0,
      color: SCOPE_COLORS.scope1,
    },
    {
      name: "Scope 2 (Electricity)",
      value: calculations?.scope2Total ?? 0,
      color: SCOPE_COLORS.scope2,
    },
    {
      name: "Scope 3 (Value Chain)",
      value: calculations?.scope3Total ?? 0,
      color: SCOPE_COLORS.scope3,
    },
  ];

  const monthlySeries = buildMonthlyEmissionsSeries(activities ?? []);
  const topEmissionSources = getTopEmissionSources(calculations?.bySource ?? {}, totalEmissionsKg);

  const facilityCount = facilities?.length ?? 0;
  const activityCount = activities?.length ?? 0;
  const setupChecklist = getSetupChecklist({
    facilityCount,
    activityCount,
    totalEmissionsKg,
  });
  const completedChecklistItems = setupChecklist.filter((item) => item.done).length;
  const nextAction = getNextRecommendedAction({
    facilityCount,
    activityCount,
    totalEmissionsKg,
  });

  const hasCalculatedData = totalEmissionsKg > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600">
            Live carbon footprint overview based on your recorded activity data
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={nextAction.href}>{nextAction.title}</Link>
          </Button>
          <Button asChild>
            <Link href="/reports">Generate Report</Link>
          </Button>
        </div>
      </div>

      {isLoading && (
        <Card>
          <CardContent className="py-8">
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <p>Loading dashboard data...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {hasError && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="py-6">
            <div className="flex items-start gap-3 text-red-700">
              <AlertCircle className="h-5 w-5 mt-0.5" />
              <p>Some dashboard data failed to load. Refresh the page and try again.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Emissions</p>
                <p className="text-2xl font-bold text-slate-900">
                  {(totalEmissionsKg / 1000).toFixed(2)} t
                </p>
                <p className="text-xs text-slate-500">CO₂e for {period}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <Leaf className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Uncertainty</p>
                <p className="text-2xl font-bold text-slate-900">±{uncertaintyPercent}%</p>
                <p className="text-xs text-slate-500">{(totalUncertaintyKg / 1000).toFixed(2)} t CO₂e</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center">
                <Activity className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Facilities</p>
                <p className="text-2xl font-bold text-slate-900">{facilityCount}</p>
                <p className="text-xs text-slate-500">of {org?.maxFacilities ?? 1} allowed</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Factory className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Setup Progress</p>
                <p className="text-2xl font-bold text-slate-900">
                  {completedChecklistItems}/{setupChecklist.length}
                </p>
                <p className="text-xs text-slate-500">
                  {hasCalculatedData ? "Ready for export" : "Complete onboarding steps"}
                </p>
              </div>
              <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {completedChecklistItems < setupChecklist.length && (
        <Card className="border-emerald-200 bg-emerald-50/60">
          <CardHeader>
            <CardTitle>Onboarding Checklist</CardTitle>
            <CardDescription>{nextAction.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {setupChecklist.map((step) => (
                <div key={step.id} className="flex items-center justify-between rounded-md bg-white/80 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle
                      className={`h-4 w-4 ${step.done ? "text-emerald-600" : "text-slate-300"}`}
                    />
                    <span className="text-sm text-slate-700">{step.label}</span>
                  </div>
                  <Link href={step.href} className="text-xs font-medium text-emerald-700 hover:text-emerald-800">
                    Open
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Emissions by Scope</CardTitle>
            <CardDescription>Current month breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            {hasCalculatedData ? (
              <>
                <div className="h-64 min-h-[256px]">
                  <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                    <PieChart>
                      <Pie
                        data={emissionsByScope}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {emissionsByScope.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${((value as number) / 1000).toFixed(2)} t CO₂e`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {emissionsByScope.map((scope) => {
                    const percent =
                      totalEmissionsKg > 0 ? ((scope.value / totalEmissionsKg) * 100).toFixed(0) : "0";
                    return (
                      <div key={scope.name} className="text-center p-2 rounded-lg bg-slate-50">
                        <p className="text-xs text-slate-600">{scope.name.split(" ")[0]}</p>
                        <p className="text-sm font-semibold" style={{ color: scope.color }}>
                          {percent}%
                        </p>
                        <p className="text-xs text-slate-500">{(scope.value / 1000).toFixed(1)} t</p>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500">
                <p className="font-medium">No scope breakdown yet</p>
                <p className="text-sm mt-1">Add activity entries for {period} to generate scope totals.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Emissions Trend</CardTitle>
            <CardDescription>Last up to 6 reported months (tonnes CO₂e)</CardDescription>
          </CardHeader>
          <CardContent>
            {monthlySeries.length > 0 ? (
              <div className="h-64 min-h-[256px]">
                <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis />
                    <Tooltip formatter={(value) => `${value} t CO₂e`} />
                    <Bar dataKey="emissionsTonnes" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500">
                <p className="font-medium">Monthly trend will appear here</p>
                <p className="text-sm mt-1">
                  Once activity data is added, we will chart actual totals month by month.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Emission Sources</CardTitle>
          <CardDescription>Highest contributors for {period}</CardDescription>
        </CardHeader>
        <CardContent>
          {topEmissionSources.length > 0 ? (
            <div className="space-y-4">
              {topEmissionSources.map((source) => (
                <div key={source.source} className="flex items-center">
                  <div className="w-52 text-sm font-medium text-slate-900">{source.source}</div>
                  <div className="flex-1 mx-4">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(source.percent, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="w-24 text-right">
                    <p className="text-sm font-medium text-slate-900">{source.amountTonnes.toFixed(2)} t</p>
                    <p className="text-xs text-slate-500">{source.percent}%</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500">
              <p className="font-medium">No emission sources yet</p>
              <p className="text-sm mt-1">Source ranking appears after your first activity calculations.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-emerald-50 border-emerald-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-emerald-900">Methodology Notes</h3>
              <p className="text-sm text-emerald-800 mt-1">
                Calculations use CEA India CO2 Baseline Database v21.0 (0.710 kg CO₂/kWh) and
                IPCC 2006 fuel-combustion guidance with uncertainty tracking per source.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {org?.cbamEnabled && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-amber-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-amber-900">CBAM 2026 Workflow</h3>
                <p className="text-sm text-amber-800 mt-1">
                  EU CBAM definitive phase is active. Export current period data once the checklist is complete.
                </p>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" className="bg-amber-600 hover:bg-amber-700" asChild>
                    <Link href="/reports">Generate CBAM Package</Link>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
