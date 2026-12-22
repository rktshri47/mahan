/** How far from the booking address a provider counts as "nearby". */
export const NEARBY_RADIUS_KM = 25;
const CLOSE_RANGE_KM = 5;
const MAX_PROVIDERS_SHOWN = 5;

export interface MatchableProvider {
  latitude?: number | null;
  longitude?: number | null;
  average_rating?: number | null;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export type DistanceFn = (lat1: number, lng1: number, lat2: number, lng2: number) => number;

export interface ProviderMatchResult<T> {
  providers: Array<T & { distance: number | null }>;
  /** True when nobody is nearby and the list holds providers from farther away. */
  beyondNearbyRadius: boolean;
}

/**
 * Picks the providers a customer may choose for a booking, from the approved
 * providers that offer the service. Ratings only affect the order: a provider
 * with no reviews yet is still offered.
 */
export function matchProvidersForBooking<T extends MatchableProvider>(
  candidates: readonly T[],
  customer: Coordinates | null,
  distanceBetween: DistanceFn,
): ProviderMatchResult<T> {
  const byRating = (a: MatchableProvider, b: MatchableProvider) =>
    (b.average_rating ?? 0) - (a.average_rating ?? 0);

  if (!customer) {
    const providers = candidates.map((p) => ({ ...p, distance: null })).sort(byRating);
    return { providers: providers.slice(0, MAX_PROVIDERS_SHOWN), beyondNearbyRadius: false };
  }

  const measured = candidates.map((p) => ({
    ...p,
    distance:
      p.latitude != null && p.longitude != null
        ? distanceBetween(customer.lat, customer.lng, Number(p.latitude), Number(p.longitude))
        : null,
  }));

  const located = measured.filter((p) => p.distance !== null);
  const unlocated = measured.filter((p) => p.distance === null).sort(byRating);
  const nearby = located.filter((p) => (p.distance ?? 0) <= NEARBY_RADIUS_KM);

  if (nearby.length > 0 || unlocated.length > 0) {
    nearby.sort((a, b) => {
      const da = a.distance ?? 0;
      const db = b.distance ?? 0;
      // Among close-by providers the better rated one comes first; otherwise the nearer one.
      if (da <= CLOSE_RANGE_KM && db <= CLOSE_RANGE_KM) return byRating(a, b) || da - db;
      return da - db;
    });
    return {
      providers: [...nearby, ...unlocated].slice(0, MAX_PROVIDERS_SHOWN),
      beyondNearbyRadius: false,
    };
  }

  // Nobody nearby: offer the nearest providers of this service instead of none.
  located.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  return {
    providers: located.slice(0, MAX_PROVIDERS_SHOWN),
    beyondNearbyRadius: located.length > 0,
  };
}
