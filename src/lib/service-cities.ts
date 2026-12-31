import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ServiceCity {
  id: string;
  name: string;
  state: string;
  is_active: boolean;
  display_order: number;
}

/** City, state and PIN code that belong to an address, when known. */
export interface AddressDetails {
  city: string | null;
  state: string | null;
  postal_code: string | null;
}

export const PIN_CODE_PATTERN = /^[1-9][0-9]{5}$/;

/** Same matching the database uses to link a booking to a city: trimmed, case-insensitive. */
export function findServiceCity<C extends Pick<ServiceCity, "name">>(cities: C[], name: string | null | undefined): C | null {
  const wanted = (name ?? "").trim().toLowerCase();
  if (!wanted) return null;
  return cities.find((city) => city.name.trim().toLowerCase() === wanted) ?? null;
}

const CITY_COLUMNS = "id, name, state, is_active, display_order";

/** Cities customers are told we serve. */
export const activeCitiesQuery = queryOptions({
  queryKey: ["service-cities", "active"],
  queryFn: async (): Promise<ServiceCity[]> => {
    const { data, error } = await supabase
      .from("service_cities")
      .select(CITY_COLUMNS)
      .eq("is_active", true)
      .order("display_order")
      .order("name");
    if (error) throw error;
    return data ?? [];
  },
  staleTime: 5 * 60 * 1000,
});

/** Every city, including switched-off ones (admin only). */
export const allCitiesQuery = queryOptions({
  queryKey: ["service-cities", "all"],
  queryFn: async (): Promise<ServiceCity[]> => {
    const { data, error } = await supabase
      .from("service_cities")
      .select(CITY_COLUMNS)
      .order("display_order")
      .order("name");
    if (error) throw error;
    return data ?? [];
  },
});
