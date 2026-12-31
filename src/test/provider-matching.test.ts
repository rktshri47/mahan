import { describe, expect, it } from "vitest";
import { matchProvidersForBooking } from "@/lib/provider-matching";

// 1 degree of latitude is treated as 100 km to keep the numbers readable.
const distance = (lat1: number, _lng1: number, lat2: number) => Math.abs(lat1 - lat2) * 100;
const customer = { lat: 0, lng: 0 };

describe("matchProvidersForBooking", () => {
  it("offers a newly approved provider that has no rating or reviews yet", () => {
    const fresh = { id: "new", latitude: 0.1, longitude: 0, average_rating: 0 };
    const result = matchProvidersForBooking([fresh], customer, distance);
    expect(result.providers.map((p) => p.id)).toEqual(["new"]);
    expect(result.beyondNearbyRadius).toBe(false);
  });

  it("leaves out providers farther than 25 km when someone is nearby", () => {
    const near = { id: "near", latitude: 0.2, longitude: 0, average_rating: 0 };
    const far = { id: "far", latitude: 0.3, longitude: 0, average_rating: 5 };
    const result = matchProvidersForBooking([far, near], customer, distance);
    expect(result.providers.map((p) => p.id)).toEqual(["near"]);
  });

  it("offers the nearest far-away providers, flagged, when nobody is within 25 km", () => {
    const far = { id: "far", latitude: 3, longitude: 0, average_rating: 5 };
    const closer = { id: "closer", latitude: 1, longitude: 0, average_rating: 0 };
    const result = matchProvidersForBooking([far, closer], customer, distance);
    expect(result.providers.map((p) => p.id)).toEqual(["closer", "far"]);
    expect(result.beyondNearbyRadius).toBe(true);
  });

  it("offers providers by rating when the customer's location is unknown", () => {
    const low = { id: "low", latitude: 0, longitude: 0, average_rating: 0 };
    const high = { id: "high", latitude: 9, longitude: 0, average_rating: 4.5 };
    const result = matchProvidersForBooking([low, high], null, distance);
    expect(result.providers.map((p) => p.id)).toEqual(["high", "low"]);
  });
});
