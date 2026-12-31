import { describe, expect, it } from "vitest";
import { PIN_CODE_PATTERN, findServiceCity } from "@/lib/service-cities";

const cities = [{ name: "Lucknow" }, { name: "Kanpur" }];

describe("findServiceCity", () => {
  it("matches a city whatever the letter case or surrounding spaces", () => {
    expect(findServiceCity(cities, "  lucknow ")).toEqual({ name: "Lucknow" });
  });

  it("returns nothing for a city outside the list or a blank value", () => {
    expect(findServiceCity(cities, "Varanasi")).toBeNull();
    expect(findServiceCity(cities, "")).toBeNull();
    expect(findServiceCity(cities, null)).toBeNull();
  });
});

describe("PIN code", () => {
  it("accepts six digits that do not start with zero", () => {
    expect(PIN_CODE_PATTERN.test("226005")).toBe(true);
  });

  it("rejects short, long or zero-led codes", () => {
    expect(PIN_CODE_PATTERN.test("22600")).toBe(false);
    expect(PIN_CODE_PATTERN.test("2260055")).toBe(false);
    expect(PIN_CODE_PATTERN.test("026005")).toBe(false);
  });
});
