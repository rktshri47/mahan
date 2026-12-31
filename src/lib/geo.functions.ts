import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  autocomplete,
  geocode,
  reverseGeocodeCoords,
  type AutocompleteSuggestion,
  type GeocodeResult,
} from "./geo.server";

// Google Maps lookups are billed per call, so each one needs a signed-in user.

export const geocodeAddressFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ address: z.string().min(1).max(500) }).parse(d))
  .handler(async ({ data }): Promise<{ result: GeocodeResult | null; error?: string }> => {
    try {
      return { result: await geocode(data.address) };
    } catch (e) {
      console.error("geocode failed", e);
      return { result: null, error: "Location service unavailable" };
    }
  });

export const reverseGeocodeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ result: GeocodeResult | null; error?: string }> => {
    try {
      return { result: await reverseGeocodeCoords(data.lat, data.lng) };
    } catch (e) {
      console.error("reverse geocode failed", e);
      return { result: null, error: "Location service unavailable" };
    }
  });

export const autocompleteAddressFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ input: z.string().min(3).max(200) }).parse(d))
  .handler(async ({ data }): Promise<{ suggestions: AutocompleteSuggestion[] }> => {
    try {
      return { suggestions: await autocomplete(data.input) };
    } catch (e) {
      console.error("autocomplete failed", e);
      return { suggestions: [] };
    }
  });
