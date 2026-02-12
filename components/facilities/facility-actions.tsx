"use client";

import { useMemo, useState } from "react";
import { api, useMutation } from "@/components/convex-provider";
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
import { toast } from "@/components/ui/toast";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";

type FacilityType = "manufacturing" | "warehouse" | "office" | "other";

type FacilityListItem = {
  _id: Id<"facilities">;
  name: string;
  location: string;
  type: FacilityType;
  state: string;
  country: string;
};

type FacilityFormState = {
  name: string;
  location: string;
  type: FacilityType;
  state: string;
  country: string;
};

const facilityTypes: Array<{ value: FacilityType; label: string }> = [
  { value: "manufacturing", label: "Manufacturing Plant" },
  { value: "warehouse", label: "Warehouse" },
  { value: "office", label: "Office" },
  { value: "other", label: "Other" },
];

export function FacilityActions({ facility }: { facility: FacilityListItem }) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formState, setFormState] = useState<FacilityFormState>({
    name: facility.name,
    location: facility.location,
    type: facility.type,
    state: facility.state,
    country: facility.country,
  });

  const updateFacility = useMutation(api.facilities.update);
  const removeFacility = useMutation(api.facilities.remove);

  const hasChanges = useMemo(
    () =>
      formState.name !== facility.name ||
      formState.location !== facility.location ||
      formState.type !== facility.type ||
      formState.state !== facility.state ||
      formState.country !== facility.country,
    [facility, formState]
  );

  const handleDialogChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setFormState({
        name: facility.name,
        location: facility.location,
        type: facility.type,
        state: facility.state,
        country: facility.country,
      });
    }
  };

  const handleSave = async () => {
    const trimmedName = formState.name.trim();
    const trimmedLocation = formState.location.trim();
    const trimmedState = formState.state.trim();
    const trimmedCountry = formState.country.trim();

    if (!trimmedName || !trimmedLocation || !trimmedState || !trimmedCountry) {
      toast.error("Missing required fields", "Name, location, state, and country are required.");
      return;
    }

    if (!hasChanges) {
      setOpen(false);
      return;
    }
    setIsSaving(true);
    try {
      await updateFacility({
        id: facility._id,
        name: trimmedName,
        location: trimmedLocation,
        type: formState.type,
        state: trimmedState,
        country: trimmedCountry,
      });
      toast.success("Facility updated", "Facility details were saved successfully.");
      setOpen(false);
    } catch (error: unknown) {
      toast.error("Update failed", getUserFacingErrorMessage(error, "Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete facility "${facility.name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await removeFacility({ id: facility._id });
      toast.success("Facility deleted", `${facility.name} was removed.`);
    } catch (error: unknown) {
      toast.error("Delete failed", getUserFacingErrorMessage(error, "Please try again."));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog open={open} onOpenChange={handleDialogChange}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
            <Pencil className="h-3 w-3 mr-1" />
            Edit
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Edit Facility</DialogTitle>
            <DialogDescription>
              Update facility details used for attribution and reporting.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor={`facility-name-${facility._id}`}>Facility Name</Label>
              <Input
                id={`facility-name-${facility._id}`}
                value={formState.name}
                onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>Facility Type</Label>
              <Select
                value={formState.type}
                onValueChange={(value: FacilityType) =>
                  setFormState((prev) => ({ ...prev, type: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {facilityTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`facility-location-${facility._id}`}>Location / Address</Label>
              <Input
                id={`facility-location-${facility._id}`}
                value={formState.location}
                onChange={(e) => setFormState((prev) => ({ ...prev, location: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor={`facility-state-${facility._id}`}>State</Label>
                <Input
                  id={`facility-state-${facility._id}`}
                  value={formState.state}
                  onChange={(e) => setFormState((prev) => ({ ...prev, state: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`facility-country-${facility._id}`}>Country</Label>
                <Input
                  id={`facility-country-${facility._id}`}
                  value={formState.country}
                  onChange={(e) => setFormState((prev) => ({ ...prev, country: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving || !hasChanges}>
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
        onClick={handleDelete}
        disabled={isDeleting}
      >
        {isDeleting ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Trash2 className="h-3 w-3 mr-1" />}
        Delete
      </Button>
    </div>
  );
}
