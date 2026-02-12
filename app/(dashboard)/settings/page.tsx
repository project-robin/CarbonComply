"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useConvexAuth, useQuery, useMutation } from "@/components/convex-provider";
import { Building2, Bell, Shield, User, Save, Loader2, Wrench } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";

const planLabels: Record<string, string> = {
  free: "Free",
  exporter: "Exporter",
  enterprise: "Enterprise",
};

type PlanType = "free" | "exporter" | "enterprise";

export default function SettingsPage() {
  const { isAuthenticated } = useConvexAuth();
  const org = useQuery(api.organizations.getCurrent, isAuthenticated ? {} : "skip");
  const updateOrg = useMutation(api.organizations.update);
  const updatePlan = useMutation(api.organizations.updatePlan);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    billingEmail: "",
    gstNumber: "",
  });

  // Check if we're in development mode
  const isDevelopment = process.env.NODE_ENV === "development";

  // Update form data when org data loads
  if (org && formData.name === "" && org.name) {
    setFormData({
      name: org.name || "",
      billingEmail: org.billingEmail || "",
      gstNumber: org.gstNumber || "",
    });
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateOrg({
        name: formData.name,
        billingEmail: formData.billingEmail,
        gstNumber: formData.gstNumber,
      });
      toast.success("Settings saved successfully", "Your organization details have been updated.");
      setIsEditing(false);
    } catch (error: unknown) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings", getUserFacingErrorMessage(error, "Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePlanChange = async (newPlan: PlanType) => {
    if (!org?._id) return;
    setIsUpdatingPlan(true);
    try {
      await updatePlan({ orgId: org._id, plan: newPlan });
      toast.success("Plan updated", `Switched to ${planLabels[newPlan]} plan. Refresh to see changes.`);
    } catch (error: unknown) {
      console.error("Error updating plan:", error);
      toast.error("Failed to update plan", getUserFacingErrorMessage(error, "Please try again."));
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="text-slate-600">Manage your organization and preferences</p>
        </div>
        {isEditing ? (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => setIsEditing(true)}>Edit Settings</Button>
        )}
      </div>

      {/* Organization Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-slate-500" />
            Organization
          </CardTitle>
          <CardDescription>Your company details and plan</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Company Name</Label>
              <Input 
                value={formData.name} 
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                readOnly={!isEditing}
                className={!isEditing ? "bg-slate-50" : ""}
              />
            </div>
            <div className="space-y-2">
              <Label>Plan</Label>
              <Input value={planLabels[org?.plan || "free"]} readOnly className="bg-slate-50" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Billing Email</Label>
              <Input 
                value={formData.billingEmail} 
                onChange={(e) => setFormData({ ...formData, billingEmail: e.target.value })}
                readOnly={!isEditing}
                className={!isEditing ? "bg-slate-50" : ""}
                placeholder="billing@company.com"
              />
            </div>
            <div className="space-y-2">
              <Label>GST Number</Label>
              <Input 
                value={formData.gstNumber} 
                onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                readOnly={!isEditing}
                className={!isEditing ? "bg-slate-50" : ""}
                placeholder="27AABCU9603R1ZX"
              />
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
            <div>
              <p className="font-medium text-slate-900">Max Facilities</p>
              <p className="text-sm text-slate-500">{org?.maxFacilities || 1} included in current plan</p>
            </div>
            <Button variant="outline" size="sm">Upgrade</Button>
          </div>
        </CardContent>
      </Card>

      {/* Compliance Features */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-slate-500" />
            Compliance Features
          </CardTitle>
          <CardDescription>Current availability of reporting modules</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <div>
              <p className="font-medium text-slate-900">CBAM Reporting</p>
              <p className="text-sm text-slate-500">EU Carbon Border Adjustment Mechanism</p>
            </div>
            <span
              className={`text-sm font-medium ${org?.cbamEnabled ? "text-emerald-600" : "text-slate-500"}`}
            >
              {org?.cbamEnabled ? "Enabled" : "Disabled"}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <div>
              <p className="font-medium text-slate-900">BRSR Section B</p>
              <p className="text-sm text-slate-500">SEBI disclosure module under development</p>
            </div>
            <span className="text-sm font-medium text-amber-700">Roadmap</span>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-slate-500" />
            Notifications
          </CardTitle>
          <CardDescription>Email alerts and reminders</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <div>
              <p className="font-medium text-slate-900">Monthly Reports</p>
              <p className="text-sm text-slate-500">Get monthly emission summaries</p>
            </div>
            <span className="text-sm text-emerald-600 font-medium">Enabled</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <div>
              <p className="font-medium text-slate-900">CBAM Deadlines</p>
              <p className="text-sm text-slate-500">Reminders for quarterly CBAM reports</p>
            </div>
            <span className="text-sm text-emerald-600 font-medium">Enabled</span>
          </div>
        </CardContent>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-slate-500" />
            Account
          </CardTitle>
          <CardDescription>Manage your login and security</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button variant="outline">Change Password</Button>
          </div>
        </CardContent>
      </Card>

      {/* Development Tools - Only shown in development mode */}
      {isDevelopment && (
        <Card className="border-amber-300 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <Wrench className="h-5 w-5 text-amber-600" />
              Development Tools
            </CardTitle>
            <CardDescription className="text-amber-700">
              These tools are only available in development mode
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-amber-900">Switch Plan (Dev Mode)</Label>
              <p className="text-sm text-amber-700">
                Current plan: <strong>{planLabels[org?.plan || "free"]}</strong>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={org?.plan === "free" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePlanChange("free")}
                  disabled={isUpdatingPlan || org?.plan === "free"}
                  className={org?.plan === "free" ? "bg-amber-600 hover:bg-amber-700" : ""}
                >
                  {isUpdatingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : "Free Plan"}
                </Button>
                <Button
                  variant={org?.plan === "exporter" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePlanChange("exporter")}
                  disabled={isUpdatingPlan || org?.plan === "exporter"}
                  className={org?.plan === "exporter" ? "bg-amber-600 hover:bg-amber-700" : ""}
                >
                  {isUpdatingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : "Exporter Plan"}
                </Button>
                <Button
                  variant={org?.plan === "enterprise" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePlanChange("enterprise")}
                  disabled={isUpdatingPlan || org?.plan === "enterprise"}
                  className={org?.plan === "enterprise" ? "bg-amber-600 hover:bg-amber-700" : ""}
                >
                  {isUpdatingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enterprise Plan"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
