// Server-only Google Maps helpers.
export type GeocodeResult = {
  latitude: number;
  longitude: number;
  formatted_address: string;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
};

type AddressComponent = { long_name: string; types: string[] };
type GoogleGeocodeResponse = {
  status: string;
  results?: {
    formatted_address: string;
    geometry: { location: { lat: number; lng: number } };
    address_components: AddressComponent[];
  }[];
};

function mapsKey(): string {
  const key = process.env["GOOGLE_MAPS_API_KEY"];
  if (!key) throw new Error("Google Maps API key not configured");
  return key;
}

function pick(components: AddressComponent[], types: string[]): string | null {
  return components.find((c) => c.types.some((t) => types.includes(t)))?.long_name ?? null;
}

async function geocodeRequest(query: string): Promise<GoogleGeocodeResponse> {
  const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${query}&key=${mapsKey()}`);
  return (await res.json()) as GoogleGeocodeResponse;
}

function toResult(data: GoogleGeocodeResponse, coords?: { lat: number; lng: number }): GeocodeResult | null {
  const first = data.results?.[0];
  if (data.status !== "OK" || !first) return null;
  return {
    latitude: coords?.lat ?? first.geometry.location.lat,
    longitude: coords?.lng ?? first.geometry.location.lng,
    formatted_address: first.formatted_address,
    city: pick(first.address_components, ["locality", "administrative_area_level_2"]),
    state: pick(first.address_components, ["administrative_area_level_1"]),
    postal_code: pick(first.address_components, ["postal_code"]),
    country: pick(first.address_components, ["country"]),
  };
}

export async function geocode(address: string): Promise<GeocodeResult | null> {
  return toResult(await geocodeRequest(`address=${encodeURIComponent(address)}`));
}

export async function reverseGeocodeCoords(lat: number, lng: number): Promise<GeocodeResult | null> {
  return toResult(await geocodeRequest(`latlng=${lat},${lng}`), { lat, lng });
}

export type AutocompleteSuggestion = {
  description: string;
  place_id: string;
  structured_formatting: { main_text: string; secondary_text: string };
};

export async function autocomplete(input: string): Promise<AutocompleteSuggestion[]> {
  const res = await fetch(
    `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${mapsKey()}&types=address`,
  );
  const data = (await res.json()) as {
    status: string;
    predictions?: {
      description: string;
      place_id: string;
      structured_formatting?: { main_text?: string; secondary_text?: string };
    }[];
  };
  if (data.status !== "OK") return [];
  return (data.predictions ?? []).map((p) => ({
    description: p.description,
    place_id: p.place_id,
    structured_formatting: {
      main_text: p.structured_formatting?.main_text ?? p.description,
      secondary_text: p.structured_formatting?.secondary_text ?? "",
    },
  }));
}

export function browserMapsKey(): string | null {
  return process.env["GOOGLE_MAPS_API_KEY"] ?? null;
}
