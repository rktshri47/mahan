// Server-only Google Maps helpers. Every call goes through the Lovable connector gateway.
const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_maps";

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

function gatewayHeaders(): Record<string, string> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const mapsKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!lovableKey || !mapsKey) throw new Error("Google Maps is not connected");
  return { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": mapsKey };
}

async function assertOk(response: Response): Promise<void> {
  if (response.ok) return;
  const body = await response.text();
  console.error(`Google Maps request failed [${response.status}]: ${body}`);
  if (response.status === 403) {
    let reason: string | undefined;
    try {
      const parsed = JSON.parse(body) as { error?: { details?: { reason?: string }[] } };
      reason = parsed.error?.details?.find((d) => d.reason)?.reason;
    } catch {
      reason = undefined;
    }
    if (reason === "API_KEY_HTTP_REFERRER_BLOCKED") {
      throw new Error(
        'Google Maps server key is referrer-restricted. In Google Cloud Console, set the server key\'s application restrictions to "None" or "IP addresses".',
      );
    }
    if (reason === "API_KEY_SERVICE_BLOCKED") {
      throw new Error(
        "Google Maps server key does not allow this API. In Google Cloud Console, add this Maps API to the server key's allowed-APIs list.",
      );
    }
    throw new Error("Google Maps request was denied (403). Check the server key's restrictions.");
  }
  throw new Error(`Google Maps request failed [${response.status}]: ${body}`);
}

/** First component matching the most preferred type, so a locality wins over a district. */
function pick(components: AddressComponent[], types: string[]): string | null {
  for (const type of types) {
    const match = components.find((c) => c.types.includes(type));
    if (match) return match.long_name;
  }
  return null;
}

async function geocodeRequest(query: string): Promise<GoogleGeocodeResponse> {
  const response = await fetch(`${GATEWAY_URL}/maps/api/geocode/json?${query}&region=in`, {
    headers: gatewayHeaders(),
  });
  await assertOk(response);
  return (await response.json()) as GoogleGeocodeResponse;
}

function toResult(data: GoogleGeocodeResponse, coords?: { lat: number; lng: number }): GeocodeResult | null {
  const first = data.results?.[0];
  if (data.status !== "OK" || !first) return null;
  // The best match can be a street or plot without a PIN code; look through the other matches too.
  const all = (data.results ?? []).flatMap((r) => r.address_components);
  const find = (types: string[]) => pick(first.address_components, types) ?? pick(all, types);
  return {
    latitude: coords?.lat ?? first.geometry.location.lat,
    longitude: coords?.lng ?? first.geometry.location.lng,
    formatted_address: first.formatted_address,
    city: find(["locality", "administrative_area_level_3", "administrative_area_level_2"]),
    state: find(["administrative_area_level_1"]),
    postal_code: find(["postal_code"]),
    country: find(["country"]),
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
  const response = await fetch(`${GATEWAY_URL}/places/v1/places:autocomplete`, {
    method: "POST",
    headers: {
      ...gatewayHeaders(),
      "Content-Type": "application/json",
      "X-Goog-FieldMask":
        "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat",
    },
    body: JSON.stringify({ input, includedRegionCodes: ["in"] }),
  });
  await assertOk(response);
  const data = (await response.json()) as {
    suggestions?: {
      placePrediction?: {
        placeId?: string;
        text?: { text?: string };
        structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
      };
    }[];
  };
  return (data.suggestions ?? []).flatMap((s) => {
    const p = s.placePrediction;
    const description = p?.text?.text;
    if (!p?.placeId || !description) return [];
    return [
      {
        description,
        place_id: p.placeId,
        structured_formatting: {
          main_text: p.structuredFormat?.mainText?.text ?? description,
          secondary_text: p.structuredFormat?.secondaryText?.text ?? "",
        },
      },
    ];
  });
}
