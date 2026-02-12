"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { api, useConvexAuth, useQuery } from "@/components/convex-provider";
import { getSidebarPlanSummary } from "@/lib/product-config.mjs";
import {
  LayoutDashboard,
  Factory,
  Activity,
  FileText,
  Compass,
  Settings,
  Leaf,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Facilities", href: "/facilities", icon: Factory },
  { name: "Activity Data", href: "/activity", icon: Activity },
  { name: "Reports", href: "/reports", icon: FileText },
  { name: "Market Match", href: "/market-match", icon: Compass },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { isAuthenticated } = useConvexAuth();
  const org = useQuery(api.organizations.getCurrent, isAuthenticated ? {} : "skip") as
    | { plan?: string; maxFacilities?: number }
    | null
    | undefined;
  const planSummary = getSidebarPlanSummary(org);

  return (
    <div className="w-64 bg-white border-r flex flex-col"
    >
      <div className="h-16 flex items-center px-6 border-b"
      >
        <Leaf className="h-6 w-6 text-emerald-600 mr-2" />
        <span className="font-bold text-slate-900"
        >CarbonComply</span>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1"
      >
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon className="h-5 w-5 mr-3" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t"
      >
        <div className="bg-emerald-50 rounded-lg p-3"
        >
          <p className="text-xs text-emerald-800 font-medium mb-1"
          >{planSummary.label} Plan</p>
          <p className="text-xs text-emerald-600"
          >{planSummary.detail}</p>
        </div>
      </div>
    </div>
  );
}
