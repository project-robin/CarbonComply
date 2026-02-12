"use client";

import { useMemo, useState } from "react";
import type { Id } from "@/convex/_generated/dataModel";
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
import { toast } from "@/components/ui/toast";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";

type ActivityRecord = {
  _id: Id<"activityData">;
  subType: string;
  description?: string;
  quantity: number;
  unit: string;
};

export function ActivityActions({ activity }: { activity: ActivityRecord }) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(activity.quantity.toString());
  const [description, setDescription] = useState(activity.description ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const updateActivity = useMutation(api.activityData.update);
  const removeActivity = useMutation(api.activityData.remove);

  const hasChanges = useMemo(() => {
    const parsedQuantity = Number.parseFloat(quantity);
    if (!Number.isFinite(parsedQuantity)) return true;
    return parsedQuantity !== activity.quantity || description !== (activity.description ?? "");
  }, [activity.description, activity.quantity, description, quantity]);

  const handleDialogChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setQuantity(activity.quantity.toString());
      setDescription(activity.description ?? "");
    }
  };

  const handleSave = async () => {
    const parsedQuantity = Number.parseFloat(quantity);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity < 0) {
      toast.error("Invalid quantity", "Enter a valid non-negative number.");
      return;
    }

    if (!hasChanges) {
      setOpen(false);
      return;
    }

    setIsSaving(true);
    try {
      await updateActivity({
        id: activity._id,
        quantity: parsedQuantity,
        description: description.trim() ? description.trim() : undefined,
      });
      toast.success("Activity updated", `${activity.subType} was updated successfully.`);
      setOpen(false);
    } catch (error: unknown) {
      toast.error("Update failed", getUserFacingErrorMessage(error, "Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete this activity entry for "${activity.subType}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await removeActivity({ id: activity._id });
      toast.success("Activity deleted", "The entry was removed.");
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
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Edit Activity</DialogTitle>
            <DialogDescription>
              Update quantity or description. Emissions will recalculate automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor={`activity-quantity-${activity._id}`}>Quantity</Label>
              <Input
                id={`activity-quantity-${activity._id}`}
                type="number"
                step="0.01"
                min="0"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
              <p className="text-xs text-slate-500">Unit: {activity.unit}</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`activity-description-${activity._id}`}>Description</Label>
              <Input
                id={`activity-description-${activity._id}`}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Optional note for audit trail"
              />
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
        {isDeleting ? (
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
        ) : (
          <Trash2 className="h-3 w-3 mr-1" />
        )}
        Delete
      </Button>
    </div>
  );
}
