import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { allCitiesQuery, findServiceCity } from "@/lib/service-cities";

export const ServiceCityManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: cities = [], isLoading } = useQuery(allCitiesQuery);
  const [name, setName] = useState("");
  const [state, setState] = useState("");
  const [saving, setSaving] = useState(false);

  const fail = (message: string) => toast({ title: "Error", description: message, variant: "destructive" });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["service-cities"] });

  const addCity = async (event: React.FormEvent) => {
    event.preventDefault();
    const cityName = name.trim();
    const stateName = state.trim();
    if (!cityName || !stateName) return;
    if (findServiceCity(cities, cityName)) {
      fail(`${cityName} is already in the list.`);
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("service_cities")
      .insert({ name: cityName, state: stateName, display_order: cities.length + 1 });
    setSaving(false);
    if (error) {
      fail(error.message);
      return;
    }
    toast({ title: "City added" });
    setName("");
    setState("");
    await refresh();
  };

  const setActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase.from("service_cities").update({ is_active: isActive }).eq("id", id);
    if (error) fail(error.message);
    await refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl">Service Cities</CardTitle>
        <CardDescription>
          Cities you serve. Bookings from a city that is not listed or switched off still come in, marked as outside
          your cities.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && <p className="text-sm text-muted-foreground">Loading cities…</p>}
        {cities.map((city) => (
          <div
            key={city.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{city.name}</p>
              <p className="truncate text-xs text-muted-foreground">{city.state}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-muted-foreground">{city.is_active ? "Active" : "Off"}</span>
              <Switch
                checked={city.is_active}
                onCheckedChange={(checked) => setActive(city.id, checked)}
                aria-label={`${city.name} active`}
              />
            </div>
          </div>
        ))}
        <form onSubmit={addCity} className="grid gap-2 pt-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <Input placeholder="City" aria-label="City" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          <Input placeholder="State" aria-label="State" value={state} onChange={(e) => setState(e.target.value)} maxLength={80} />
          <Button type="submit" variant="outline" disabled={saving || !name.trim() || !state.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            Add city
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
