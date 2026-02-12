"use client";

import { useState, useMemo } from "react";
import { api, useMutation, useQuery, useConvexAuth } from "@/components/convex-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Loader2, Zap, Fuel, Package, Truck, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/toast";
import type { Id } from "@/convex/_generated/dataModel";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";

type ActivityType = "electricity" | "fuel" | "material" | "transport" | "waste";

type ActivityTypeConfig = {
  value: ActivityType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  scope: string;
};

type EmissionFactorOption = {
  key: string;
  category: ActivityType;
  name: string;
  factor: number;
  unit: string;
  scope: string;
  source: string;
  year: number;
};

type FacilityOption = {
  _id: Id<"facilities">;
  name: string;
};

type FormData = {
  facilityId: string;
  type: ActivityType;
  subType: string;
  description: string;
  quantity: string;
  unit: string;
  period: string;
  invoiceUrl: string;
};

const activityTypes: ActivityTypeConfig[] = [
  { value: "electricity", label: "Electricity", icon: Zap, scope: "Scope 2" },
  { value: "fuel", label: "Fuel", icon: Fuel, scope: "Scope 1" },
  { value: "material", label: "Materials", icon: Package, scope: "Scope 3" },
  { value: "transport", label: "Transport", icon: Truck, scope: "Scope 3" },
  { value: "waste", label: "Waste", icon: Trash2, scope: "Scope 3" },
];

function isActivityType(value: string): value is ActivityType {
  return activityTypes.some((activityType) => activityType.value === value);
}

export function AddActivityDialog() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<ActivityType>("electricity");
  
  const [formData, setFormData] = useState<FormData>({
    facilityId: "",
    type: "electricity",
    subType: "",
    description: "",
    quantity: "",
    unit: "",
    period: new Date().toISOString().slice(0, 7), // YYYY-MM format
    invoiceUrl: "",
  });

  const { isAuthenticated } = useConvexAuth();
  const facilities = useQuery(api.facilities.list, isAuthenticated ? {} : "skip") as
    | FacilityOption[]
    | undefined
    | null;
  const emissionFactors = useQuery(api.activityData.getEmissionFactorsList, isAuthenticated ? {} : "skip") as
    | EmissionFactorOption[]
    | undefined
    | null;
  const createActivity = useMutation(api.activityData.create);

  const hasFacilities = Array.isArray(facilities) && facilities.length > 0;
  const currentMonth = new Date().toISOString().slice(0, 7);

  // Filter factors by selected type
  const availableFactors = useMemo(() => {
    if (!emissionFactors) return [];
    return emissionFactors.filter((factor) => factor.category === activeTab);
  }, [emissionFactors, activeTab]);

  // Get selected factor details
  const selectedFactor = useMemo(() => {
    if (!formData.subType || !emissionFactors) return null;
    return emissionFactors.find(
      (factor) => factor.key === formData.subType && factor.category === activeTab
    );
  }, [formData.subType, emissionFactors, activeTab]);

  // Calculate emissions preview
  const calculatedEmissions = useMemo(() => {
    if (!selectedFactor || !formData.quantity) return 0;
    const quantity = parseFloat(formData.quantity);
    if (isNaN(quantity)) return 0;
    return quantity * selectedFactor.factor;
  }, [selectedFactor, formData.quantity]);

  const handleTabChange = (value: string) => {
    if (!isActivityType(value)) return;
    setActiveTab(value);
    setFormData((prev) => ({
      ...prev,
      type: value,
      subType: "",
      unit: "",
    }));
  };

  const handleSubTypeChange = (value: string) => {
    const factor = emissionFactors?.find(
      (emissionFactor) => emissionFactor.key === value && emissionFactor.category === activeTab
    );
    setFormData((prev) => ({
      ...prev,
      subType: value,
      unit: factor?.unit || "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasFacilities) {
      toast.info("Add a facility first", "Create at least one facility before recording activity data.");
      return;
    }
    if (!formData.facilityId || !formData.subType || !formData.quantity) return;

    setIsLoading(true);
    try {
      await createActivity({
        facilityId: formData.facilityId as Id<"facilities">,
        type: formData.type,
        subType: formData.subType,
        description: formData.description,
        quantity: parseFloat(formData.quantity),
        unit: formData.unit,
        period: formData.period,
        invoiceUrl: formData.invoiceUrl || undefined,
      });

      toast.success("Activity added successfully", `Recorded ${formData.quantity} ${formData.unit} of ${formData.subType}.`);
      
      setOpen(false);
      setFormData({
        facilityId: "",
        type: "electricity",
        subType: "",
        description: "",
        quantity: "",
        unit: "",
        period: new Date().toISOString().slice(0, 7),
        invoiceUrl: "",
      });
    } catch (error: unknown) {
      console.error("Error creating activity:", error);
      toast.error(
        "Failed to add activity",
        getUserFacingErrorMessage(error, "Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700"
          disabled={!hasFacilities}
          title={!hasFacilities ? "Add a facility first to enable activity entry." : undefined}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Activity
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Activity Data</DialogTitle>
            <DialogDescription>
              Record energy use, fuel consumption, or material inputs for carbon calculation.
            </DialogDescription>
          </DialogHeader>

          {!hasFacilities && (
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Create a facility first. Activity data must be linked to a facility for reporting.
            </div>
          )}

          <div className="space-y-4 py-4">
            {/* Facility Selection */}
            <div className="grid gap-2">
              <Label htmlFor="facility">Facility *</Label>
              <Select
                value={formData.facilityId}
                onValueChange={(value) => setFormData({ ...formData, facilityId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a facility" />
                </SelectTrigger>
                <SelectContent>
                  {facilities?.map((facility) => (
                    <SelectItem key={facility._id} value={facility._id}>
                      {facility.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Activity Type Tabs */}
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList className="grid grid-cols-5">
                {activityTypes.map((type) => (
                  <TabsTrigger key={type.value} value={type.value} className="flex flex-col items-center gap-1 py-2">
                    <type.icon className="h-4 w-4" />
                    <span className="text-xs">{type.label}</span>
                  </TabsTrigger>
                ))}
              </TabsList>

              {activityTypes.map((type) => (
                <TabsContent key={type.value} value={type.value} className="space-y-4">
                  <div className="grid gap-2">
                    <Label>{type.label} Type *</Label>
                    <Select value={formData.subType} onValueChange={handleSubTypeChange}>
                      <SelectTrigger>
                        <SelectValue placeholder={`Select ${type.label.toLowerCase()} type`} />
                      </SelectTrigger>
                      <SelectContent>
                        {availableFactors.map((factor) => (
                          <SelectItem key={factor.key} value={factor.key}>
                            {factor.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            {/* Quantity and Unit */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="e.g., 1000"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit">Unit</Label>
                <Input
                  id="unit"
                  placeholder="Auto-filled"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  readOnly
                  className="bg-slate-50"
                />
              </div>
            </div>

            {/* Period */}
            <div className="grid gap-2">
              <Label htmlFor="period">Period *</Label>
              <Input
                id="period"
                type="month"
                value={formData.period}
                onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                max={currentMonth}
                required
              />
            </div>

            {/* Description */}
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="e.g., January electricity bill from MSEDCL"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Emissions Preview */}
            {selectedFactor && calculatedEmissions > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <h4 className="font-medium text-emerald-900 mb-2">Emission Calculation Preview</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-emerald-700">Emission Factor:</span>
                    <span className="font-medium">{selectedFactor.factor} {selectedFactor.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-700">Source:</span>
                    <span className="font-medium">{selectedFactor.source} ({selectedFactor.year})</span>
                  </div>
                  <div className="flex justify-between border-t border-emerald-200 pt-2 mt-2">
                    <span className="text-emerald-900 font-medium">Calculated Emissions:</span>
                    <span className="font-bold text-emerald-900">{calculatedEmissions.toFixed(3)} kg CO₂e</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !hasFacilities || !formData.facilityId || !formData.subType || !formData.quantity}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Add Activity"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
