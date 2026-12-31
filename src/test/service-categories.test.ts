import { describe, expect, it } from "vitest";
import { groupServicesForCustomers, type CatalogueService, type CategoryRow } from "@/lib/service-categories";

const category = (id: string, order: number, overrides: Partial<CategoryRow> = {}): CategoryRow => ({
  id,
  title: id,
  description: "",
  note: null,
  theme: "neutral",
  icon: "Sparkles",
  display_order: order,
  is_active: true,
  is_featured: false,
  ...overrides,
});

const service = (id: string, categoryId: string | null, overrides: Partial<CatalogueService> = {}): CatalogueService => ({
  id,
  title: id,
  description: "",
  tagline: null,
  icon: "Sparkles",
  price_range: "",
  is_active: true,
  category_id: categoryId,
  display_order: 0,
  ...overrides,
});

describe("groupServicesForCustomers", () => {
  it("hides a category whose services are all switched off", () => {
    const groups = groupServicesForCustomers(
      [category("vedic", 1), category("home", 2)],
      [service("pooja", "vedic"), service("construction", "home", { is_active: false })],
    );
    expect(groups.map((group) => group.category?.id)).toEqual(["vedic"]);
  });

  it("hides a switched-off category even when its services are active", () => {
    const groups = groupServicesForCustomers(
      [category("vedic", 1, { is_active: false })],
      [service("pooja", "vedic")],
    );
    expect(groups.flatMap((group) => group.services.map((s) => s.id))).toEqual([]);
  });

  it("never offers an inactive service inside a visible category", () => {
    const groups = groupServicesForCustomers(
      [category("vedic", 1)],
      [service("pooja", "vedic"), service("tourism", "vedic", { is_active: false })],
    );
    expect(groups[0]?.services.map((s) => s.id)).toEqual(["pooja"]);
  });

  it("follows the admin's order for categories and for services", () => {
    const groups = groupServicesForCustomers(
      [category("events", 3), category("vedic", 1)],
      [
        service("astro", "vedic", { display_order: 3 }),
        service("pooja", "vedic", { display_order: 1 }),
        service("event", "events"),
      ],
    );
    expect(groups.map((group) => group.category?.id)).toEqual(["vedic", "events"]);
    expect(groups[0]?.services.map((s) => s.id)).toEqual(["pooja", "astro"]);
  });

  it("keeps an active service without a category bookable, in a last group", () => {
    const groups = groupServicesForCustomers([category("vedic", 1)], [service("pooja", "vedic"), service("new", null)]);
    expect(groups.at(-1)?.category).toBeNull();
    expect(groups.at(-1)?.services.map((s) => s.id)).toEqual(["new"]);
  });
});
