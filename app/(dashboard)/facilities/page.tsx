"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { api, useConvexAuth, useQuery } from "@/components/convex-provider";
import { AlertCircle, Building2, Factory, Loader2, MapPin } from "lucide-react";
import { AddFacilityDialog } from "@/components/facilities/add-facility-dialog";
import { FacilityActions } from "@/components/facilities/facility-actions";
import type { Id } from "@/convex/_generated/dataModel";

type FacilityType = "manufacturing" | "warehouse" | "office" | "other";

type FacilityListItem = {
  _id: Id<"facilities">;
  name: string;
  location: string;
  type: FacilityType;
  state: string;
  country: string;
};

const facilityTypeLabels: Record<FacilityType, string> = {
  manufacturing: "Manufacturing plant",
  warehouse: "Warehouse",
  office: "Office",
  other: "Other",
};

export default function FacilitiesPage() {
  const { isAuthenticated } = useConvexAuth();
  const facilities = useQuery(api.facilities.list, isAuthenticated ? {} : "skip") as
    | FacilityListItem[]
    | null
    | undefined;

  const isLoading = facilities === undefined;
  const hasError = facilities === null;
  const facilityCount = facilities?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Facilities</h1>
          <p className="text-slate-600">
            Manage your sites before recording monthly activity and generating reports.
          </p>
        </div>
        <AddFacilityDialog />
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <p>Loading facilities...</p>
            </div>
          </CardContent>
        </Card>
      ) : hasError ? (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="py-10">
            <div className="flex flex-col items-center gap-2 text-red-700">
              <AlertCircle className="h-8 w-8" />
              <p>Unable to load facilities. Refresh and try again.</p>
            </div>
          </CardContent>
        </Card>
      ) : facilityCount === 0 ? (
        <Card className="border-dashed border-2 border-emerald-300 bg-emerald-50/50">
          <CardContent className="py-10">
            <div className="max-w-xl">
              <h2 className="text-lg font-semibold text-slate-900">Start with your first facility</h2>
              <p className="text-sm text-slate-600 mt-2">
                Facilities define where emissions belong. Add each plant, warehouse, or office once,
                then reuse it for monthly activity entries and report exports.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <AddFacilityDialog />
                <Link href="/activity" className="text-sm font-medium text-emerald-700 hover:text-emerald-800">
                  Continue to activity setup after adding a facility
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {facilities.map((facility) => (
            <Card key={facility._id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-lg bg-emerald-100 flex items-center justify-center">
                      <Factory className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">{facility.name}</h3>
                      <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                        <MapPin className="h-3 w-3" />
                        {facility.location || "Location not set"}
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <span className="text-xs px-2 py-1 bg-slate-100 rounded-full text-slate-600 capitalize">
                          {facilityTypeLabels[facility.type]}
                        </span>
                        <span className="text-xs px-2 py-1 bg-blue-50 rounded-full text-blue-600">
                          {facility.state || "State pending"}
                        </span>
                        <span className="text-xs px-2 py-1 bg-blue-50 rounded-full text-blue-600">
                          {facility.country || "Country pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <FacilityActions facility={facility} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <Building2 className="h-5 w-5 text-blue-700" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-900">What to enter for each facility</h3>
              <p className="text-sm text-blue-800 mt-1">
                Use the legal site name, operating location, and correct facility type so emissions
                are traceable during audits and report exports.
              </p>
              <p className="text-sm text-blue-800 mt-2">
                Tip: Keep names stable month-to-month. Example: &quot;Pune Plant A&quot;, not
                &quot;Plant this month&quot;.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
