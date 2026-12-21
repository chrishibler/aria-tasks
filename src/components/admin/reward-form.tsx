"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { PROFILE_COLORS } from "@/lib/constants";
import type { Reward, Profile } from "@/types";
import { cn } from "@/lib/utils";

interface RewardFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    name: string;
    description: string;
    emoji: string;
    starCost: number;
    profileIds: string[];
    renewable: boolean;
    available: boolean;
  }) => Promise<void>;
  initial?: Reward;
  profiles: Profile[];
}

export function RewardForm({ open, onOpenChange, onSubmit, initial, profiles }: RewardFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [emoji, setEmoji] = useState(initial?.emoji ?? "");
  const [starCost, setStarCost] = useState(initial?.starCost ?? 50);
  const [profileIds, setProfileIds] = useState<string[]>(initial?.profileIds ?? []);
  const [renewable, setRenewable] = useState(initial?.renewable ?? true);
  const [available, setAvailable] = useState(initial?.available ?? true);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  function toggleProfile(id: string) {
    setProfileIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSubmit({
        name,
        description,
        // Always a string: Firestore rejects undefined, and "" lets an edit
        // clear the emoji.
        emoji: emoji.trim(),
        starCost,
        profileIds,
        renewable,
        available,
      });
    } catch (error) {
      // Stay open with everything still filled in so it can be retried.
      console.error("Failed to save reward", error);
      setFailed(true);
      return;
    } finally {
      setSaving(false);
    }
    if (!initial) {
      setName("");
      setDescription("");
      setEmoji("");
      setStarCost(50);
      setProfileIds([]);
      setRenewable(true);
      setAvailable(true);
    }
    onOpenChange(false);
  }

  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange} className="max-w-md">
      <DialogHeader>
        <DialogTitle>{initial ? "Edit Reward" : "New Reward"}</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-3">
          <div className="w-16">
            <Label htmlFor="rewardEmoji">Emoji</Label>
            <Input
              id="rewardEmoji"
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              className="text-center text-xl placeholder:opacity-30"
              // Counts UTF-16 units, and one emoji can take several.
              maxLength={16}
              placeholder="🎮"
            />
          </div>
          <div className="flex-1">
            <Label htmlFor="rewardName">Name</Label>
            <Input
              id="rewardName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="30 min iPad time"
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
          />
        </div>

        <div>
          <Label htmlFor="starCost">Star Cost</Label>
          <Input
            id="starCost"
            type="number"
            min={1}
            value={starCost}
            onChange={(e) => setStarCost(parseInt(e.target.value) || 1)}
          />
        </div>

        {/* Profile selection */}
        <div>
          <Label>Available to (leave empty for all)</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {profiles.map((profile) => {
              const colors = PROFILE_COLORS[profile.color];
              const selected = profileIds.includes(profile.id);
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => toggleProfile(profile.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                    selected
                      ? `${colors.bg} ${colors.text} ring-1`
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  )}
                  style={selected ? { "--tw-ring-color": colors.hex } as React.CSSProperties : undefined}
                >
                  {profile.avatarInitial} {profile.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Switch isSelected={renewable} onChange={setRenewable} />
          <Label>Renewable (can redeem multiple times)</Label>
        </div>

        <div className="flex items-center gap-3">
          <Switch isSelected={available} onChange={setAvailable} />
          <Label>Available for redemption</Label>
        </div>

        {failed && (
          <p role="alert" className="text-sm text-destructive">
            Couldn&apos;t save this reward. Please try again.
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onPress={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" isDisabled={!name.trim() || saving}>
            {saving ? "Saving..." : initial ? "Save" : "Create"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
