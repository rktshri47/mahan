import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Briefcase, Home, Loader2, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { geocodeAddressFn } from "@/lib/geo.functions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SavedAddress {
  id: string;
  address_text: string;
  label: string | null;
  is_default: boolean;
}

const LABELS = [
  { value: "home", text: "Home", icon: Home },
  { value: "work", text: "Work", icon: Briefcase },
  { value: "other", text: "Other", icon: MapPin },
] as const;

type AddressLabel = (typeof LABELS)[number]["value"];

const MIN_ADDRESS_LENGTH = 5;

const labelOf = (label: string | null) => LABELS.find((item) => item.value === label) ?? LABELS[2];

export function ProfileAddresses({ userId }: { userId: string }) {
  const geocode = useServerFn(geocodeAddressFn);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const [addressText, setAddressText] = useState("");
  const [label, setLabel] = useState<AddressLabel>("home");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SavedAddress | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("user_addresses")
      .select("id, address_text, label, is_default")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Could not load your addresses");
    } else {
      setAddresses(data);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setAddressText("");
    setLabel("home");
  };

  const openForNew = () => {
    setEditing(null);
    setAddressText("");
    setLabel("home");
    setFormOpen(true);
  };

  const openForEdit = (address: SavedAddress) => {
    setEditing(address);
    setAddressText(address.address_text);
    setLabel(labelOf(address.label).value);
    setFormOpen(true);
  };

  // The map position is a bonus for matching nearby providers; the address is saved without it too.
  const findPlace = async (address: string) => {
    try {
      const found = await geocode({ data: { address } });
      return found.result ?? null;
    } catch {
      return null;
    }
  };

  const handleSave = async () => {
    const text = addressText.trim();
    if (text.length < MIN_ADDRESS_LENGTH) {
      toast.error("Please enter a complete address");
      return;
    }
    setSaving(true);
    try {
      if (editing && editing.address_text === text) {
        const { error } = await supabase.from("user_addresses").update({ label }).eq("id", editing.id);
        if (error) throw error;
      } else {
        const place = await findPlace(text);
        const fields = {
          address_text: text,
          label,
          latitude: place?.latitude ?? null,
          longitude: place?.longitude ?? null,
          city: place?.city ?? null,
          state: place?.state ?? null,
          postal_code: place?.postal_code ?? null,
        };
        const { error } = editing
          ? await supabase.from("user_addresses").update(fields).eq("id", editing.id)
          : await supabase
              .from("user_addresses")
              .insert({ ...fields, user_id: userId, is_default: addresses.length === 0 });
        if (error) throw error;
      }
      toast.success(editing ? "Address updated" : "Address saved");
      closeForm();
      await load();
    } catch (error) {
      console.error("Error saving address:", error);
      toast.error("Could not save the address. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (address: SavedAddress) => {
    const cleared = await supabase.from("user_addresses").update({ is_default: false }).eq("user_id", userId);
    const { error } = cleared.error
      ? cleared
      : await supabase.from("user_addresses").update({ is_default: true }).eq("id", address.id);
    if (error) {
      toast.error("Could not change the default address");
    } else {
      toast.success("Default address updated");
    }
    await load();
  };

  const handleDelete = async () => {
    const target = deleteTarget;
    if (!target) return;
    setDeleteTarget(null);
    const { error } = await supabase.from("user_addresses").delete().eq("id", target.id);
    if (error) {
      toast.error("Could not delete the address");
      return;
    }
    // Keep one address as the default when the default one is removed.
    const next = addresses.find((item) => item.id !== target.id);
    if (target.is_default && next) {
      await supabase.from("user_addresses").update({ is_default: true }).eq("id", next.id);
    }
    if (editing?.id === target.id) closeForm();
    toast.success("Address deleted");
    await load();
  };

  return (
    <Card className="shadow-card border-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0">
          <CardTitle className="font-heading text-xl">Saved addresses</CardTitle>
          <CardDescription className="font-body">Used to fill in your address when you book.</CardDescription>
        </div>
        {!formOpen && (
          <Button variant="outline" size="sm" className="shrink-0 font-body" onClick={openForNew}>
            <Plus className="w-4 h-4 mr-1" />
            Add address
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <Skeleton className="h-16 w-full" />
        ) : addresses.length === 0 && !formOpen ? (
          <p className="font-body text-sm text-muted-foreground">You have not saved any address yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {addresses.map((address) => {
              const kind = labelOf(address.label);
              const Icon = kind.icon;
              return (
                <li key={address.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-body font-medium text-foreground">{kind.text}</span>
                      {address.is_default && (
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-body">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="font-body text-sm text-muted-foreground break-words">{address.address_text}</p>
                  </div>
                  <div className="flex shrink-0">
                    {!address.is_default && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        aria-label="Set as default address"
                        title="Set as default"
                        onClick={() => void handleSetDefault(address)}
                      >
                        <Star className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      aria-label="Edit address"
                      title="Edit"
                      onClick={() => openForEdit(address)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      aria-label="Delete address"
                      title="Delete"
                      onClick={() => setDeleteTarget(address)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {formOpen && (
          <div className="space-y-3 rounded-lg border border-border p-4">
            <Label htmlFor="profile-address" className="font-body">
              {editing ? "Edit address" : "New address"}
            </Label>
            <Textarea
              id="profile-address"
              rows={3}
              className="font-body"
              placeholder="House number, street, area, city, PIN code"
              value={addressText}
              onChange={(event) => setAddressText(event.target.value)}
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Address type">
              {LABELS.map((item) => (
                <Button
                  key={item.value}
                  type="button"
                  size="sm"
                  variant={label === item.value ? "default" : "outline"}
                  aria-pressed={label === item.value}
                  className={cn("font-body")}
                  onClick={() => setLabel(item.value)}
                >
                  <item.icon className="w-4 h-4 mr-1" />
                  {item.text}
                </Button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" className="font-body" onClick={closeForm} disabled={saving}>
                Cancel
              </Button>
              <Button type="button" className="font-body" onClick={() => void handleSave()} disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editing ? "Save changes" : "Save address"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this address?</AlertDialogTitle>
            <AlertDialogDescription>{deleteTarget?.address_text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
