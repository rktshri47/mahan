import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { allCitiesQuery } from "@/lib/service-cities";
import {
  STAFF_ROLES,
  areaLabel,
  contactLine,
  hasFullDashboard,
  needsArea,
  staffAreaError,
  staffDirectoryQuery,
  staffRoleLabel,
  type StaffArea,
  type StaffMember,
} from "@/lib/staff";

interface Person {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  staff_role: string | null;
}

interface Draft {
  person: Person;
  isNew: boolean;
  role: string;
  active: boolean;
  notes: string;
  areas: StaffArea[];
}

const ALL_CATEGORIES = "all";
const emptyArea: StaffArea = { city_id: null, state: null, category_id: null };
const personName = (person: Pick<Person, "full_name" | "phone">) => person.full_name?.trim() || person.phone || "Unnamed user";
/** One select holds both kinds of place: "city:<id>" or "state:<name>". */
const placeValue = (area: StaffArea) => (area.city_id ? `city:${area.city_id}` : area.state ? `state:${area.state}` : "");

export function StaffManagement() {
  const queryClient = useQueryClient();
  const { data: staff = [], isLoading, isError } = useQuery(staffDirectoryQuery);
  const { data: cities = [] } = useQuery(allCitiesQuery);
  const { data: categories = [] } = useQuery({
    queryKey: ["staff", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_categories").select("id, title").order("display_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const states = [...new Set(cities.map((city) => city.state))].sort();

  const [finding, setFinding] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Person[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: staffDirectoryQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: ["staff", "my-role"] }),
      queryClient.invalidateQueries({ queryKey: ["activity-record"] }),
    ]);

  const findPeople = async (event: React.FormEvent) => {
    event.preventDefault();
    if (search.trim().length < 3) return;
    setSearching(true);
    const { data, error } = await supabase.rpc("staff_find_users", { p_search: search.trim() });
    setSearching(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setResults(data ?? []);
  };

  const openNew = (person: Person) => {
    setFinding(false);
    setConfirmRemove(false);
    setDraft({ person, isNew: true, role: "city_manager", active: true, notes: "", areas: [{ ...emptyArea }] });
  };

  const openEdit = (member: StaffMember) => {
    setConfirmRemove(false);
    setDraft({
      person: { ...member, staff_role: member.staff_role },
      isNew: false,
      role: member.staff_role,
      active: member.is_active,
      notes: member.notes ?? "",
      areas: member.areas.length > 0
        ? member.areas.map((area) => ({ city_id: area.city_id, state: area.state, category_id: area.category_id }))
        : [{ ...emptyArea }],
    });
  };

  const setArea = (index: number, area: StaffArea) =>
    setDraft((current) => current && { ...current, areas: current.areas.map((item, i) => (i === index ? area : item)) });

  const save = async () => {
    if (!draft) return;
    const areas = needsArea(draft.role) ? draft.areas : [];
    const problem = staffAreaError(draft.role, areas);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    const { error } = await supabase.rpc("staff_save_member", {
      p_user_id: draft.person.user_id,
      p_role: draft.role,
      p_active: draft.active,
      p_notes: draft.notes,
      p_assignments: areas.map((area) => ({ city_id: area.city_id, state: area.state, category_id: area.category_id })),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(draft.isNew ? "Staff member added." : "Staff member updated.");
    setDraft(null);
    await refresh();
  };

  const remove = async () => {
    if (!draft) return;
    setSaving(true);
    const { error } = await supabase.rpc("staff_remove_member", { p_user_id: draft.person.user_id });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Removed from staff.");
    setDraft(null);
    await refresh();
  };

  return (
    <Card>
      <CardHeader>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0">
            <CardTitle>Staff</CardTitle>
            <CardDescription>
              Super Admin and Admin can use the dashboard today. Other roles and their cities are saved now; their own
              limited screens open in the next step.
            </CardDescription>
          </div>
          <Button onClick={() => { setSearch(""); setResults(null); setFinding(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Add staff member
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && <p className="text-sm text-muted-foreground">Loading staff…</p>}
        {isError && <p className="text-sm text-destructive">Could not load the staff list.</p>}
        {staff.map((member) => (
          <div key={member.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border px-3 py-2.5">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-medium">{personName(member)}</p>
                <Badge variant={hasFullDashboard(member.staff_role) ? "default" : "secondary"}>{staffRoleLabel(member.staff_role)}</Badge>
                {!member.is_active && <Badge variant="outline">Paused</Badge>}
              </div>
              <p className="truncate text-xs text-muted-foreground">{contactLine(member.phone, member.email) || "No contact details"}</p>
              <p className="text-xs text-muted-foreground">
                {needsArea(member.staff_role) ? member.areas.map(areaLabel).join(", ") || "No area chosen" : "All India"}
              </p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => openEdit(member)}>
              Edit
            </Button>
          </div>
        ))}
      </CardContent>

      <Dialog open={finding} onOpenChange={setFinding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add staff member</DialogTitle>
            <DialogDescription>The person must already have an account on the site. Search by name, phone or email.</DialogDescription>
          </DialogHeader>
          <form onSubmit={findPeople} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="At least 3 letters or digits" aria-label="Search people" />
            <Button type="submit" variant="outline" disabled={searching || search.trim().length < 3}>
              <Search className="mr-2 h-4 w-4" />
              Search
            </Button>
          </form>
          <div className="space-y-2">
            {results?.length === 0 && <p className="text-sm text-muted-foreground">No account matches that search.</p>}
            {results?.map((person) => (
              <div key={person.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{personName(person)}</p>
                  <p className="truncate text-xs text-muted-foreground">{contactLine(person.phone, person.email)}</p>
                </div>
                {person.staff_role ? (
                  <Badge variant="secondary" className="shrink-0">{staffRoleLabel(person.staff_role)}</Badge>
                ) : (
                  <Button size="sm" className="shrink-0" onClick={() => openNew(person)}>Choose</Button>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open) setDraft(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {draft && (
            <>
              <DialogHeader>
                <DialogTitle>{personName(draft.person)}</DialogTitle>
                <DialogDescription>{contactLine(draft.person.phone, draft.person.email) || "Staff role and areas"}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="staff-role">Role</Label>
                  <Select value={draft.role} onValueChange={(role) => setDraft({ ...draft, role })}>
                    <SelectTrigger id="staff-role"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STAFF_ROLES.map((role) => (
                        <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">{STAFF_ROLES.find((role) => role.value === draft.role)?.summary}</p>
                </div>

                {needsArea(draft.role) && (
                  <div className="space-y-2">
                    <Label>Areas</Label>
                    {draft.areas.map((area, index) => (
                      <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
                        <Select
                          value={placeValue(area)}
                          onValueChange={(value) =>
                            setArea(index, value.startsWith("city:")
                              ? { ...area, city_id: value.slice(5), state: null }
                              : { ...area, city_id: null, state: value.slice(6) })
                          }
                        >
                          <SelectTrigger aria-label="City or state"><SelectValue placeholder="City" /></SelectTrigger>
                          <SelectContent>
                            {cities.map((city) => (
                              <SelectItem key={city.id} value={`city:${city.id}`}>{city.name}</SelectItem>
                            ))}
                            {draft.role === "state_manager" && states.map((state) => (
                              <SelectItem key={state} value={`state:${state}`}>All of {state}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={area.category_id ?? ALL_CATEGORIES}
                          onValueChange={(value) => setArea(index, { ...area, category_id: value === ALL_CATEGORIES ? null : value })}
                        >
                          <SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
                            {categories.map((category) => (
                              <SelectItem key={category.id} value={category.id}>{category.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost" size="icon" aria-label="Remove area" disabled={draft.areas.length === 1}
                          onClick={() => setDraft({ ...draft, areas: draft.areas.filter((_, i) => i !== index) })}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={() => setDraft({ ...draft, areas: [...draft.areas, { ...emptyArea }] })}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add another area
                    </Button>
                    <p className="text-xs text-muted-foreground">New cities are added under Services → Service Cities.</p>
                  </div>
                )}

                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <Label htmlFor="staff-active">Active</Label>
                    <p className="text-sm text-muted-foreground">Switch off to pause this person's staff access without removing them.</p>
                  </div>
                  <Switch id="staff-active" checked={draft.active} onCheckedChange={(active) => setDraft({ ...draft, active })} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="staff-notes">Note (optional)</Label>
                  <Textarea id="staff-notes" rows={2} maxLength={300} value={draft.notes}
                    onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:justify-between">
                {draft.isNew ? <span /> : confirmRemove ? (
                  <Button variant="destructive" onClick={remove} disabled={saving}>Yes, remove from staff</Button>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirmRemove(true)} disabled={saving}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                )}
                <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
