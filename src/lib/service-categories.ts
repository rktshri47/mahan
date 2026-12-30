import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CategoryRow {
  id: string;
  title: string;
  description: string;
  note: string | null;
  theme: string;
  icon: string;
  display_order: number;
  is_active: boolean;
  is_featured: boolean;
}

export interface CatalogueService {
  id: string;
  title: string;
  description: string;
  tagline: string | null;
  icon: string;
  price_range: string;
  is_active: boolean;
  category_id: string | null;
  display_order: number;
}

export interface CategoryGroup<S extends CatalogueService = CatalogueService> {
  /** null for active services that have no (active) category assigned yet. */
  category: CategoryRow | null;
  services: S[];
}

const byOrderThenTitle = <T extends { display_order: number; title: string }>(a: T, b: T) =>
  a.display_order - b.display_order || a.title.localeCompare(b.title);

/**
 * What a customer may see: active services under their active category, in admin order.
 * A category that is switched off, or has no active service, is left out entirely.
 * Active services without a category are kept in a final "other" group so they stay bookable.
 */
export function groupServicesForCustomers<S extends CatalogueService>(
  categories: CategoryRow[],
  services: S[],
): CategoryGroup<S>[] {
  const active = services.filter((service) => service.is_active);
  const categoryIds = new Set(categories.map((category) => category.id));
  const groups: CategoryGroup<S>[] = [...categories]
    .filter((category) => category.is_active)
    .sort(byOrderThenTitle)
    .map((category) => ({
      category,
      services: active.filter((service) => service.category_id === category.id).sort(byOrderThenTitle),
    }))
    .filter((group) => group.services.length > 0);

  const uncategorised = active
    .filter((service) => service.category_id === null || !categoryIds.has(service.category_id))
    .sort(byOrderThenTitle);
  if (uncategorised.length > 0) groups.push({ category: null, services: uncategorised });
  return groups;
}

/** One short line for a service row: the tagline, else the first sentence of the description. */
export function serviceShortLine(service: Pick<CatalogueService, "tagline" | "description">): string {
  const tagline = service.tagline?.trim();
  if (tagline) return tagline;
  const [first] = service.description.split(/(?<=[.!?])\s/);
  return (first ?? service.description).trim();
}

export async function fetchServiceCatalogue(): Promise<CategoryGroup[]> {
  const [categories, services] = await Promise.all([
    supabase
      .from("service_categories")
      .select("id,title,description,note,theme,icon,display_order,is_active,is_featured"),
    supabase
      .from("services")
      .select("id,title,description,tagline,icon,price_range,is_active,category_id,display_order")
      .eq("is_active", true),
  ]);
  if (categories.error) throw categories.error;
  if (services.error) throw services.error;
  return groupServicesForCustomers(categories.data, services.data);
}

export const serviceCatalogueQuery = queryOptions({
  queryKey: ["service-catalogue"],
  queryFn: fetchServiceCatalogue,
});

export const CATEGORY_THEMES = ["saffron", "green", "blue", "neutral"] as const;

interface ThemeClasses {
  card: string;
  icon: string;
  link: string;
}

const NEUTRAL_THEME: ThemeClasses = {
  card: "border-border bg-card",
  icon: "bg-muted text-foreground",
  link: "text-foreground",
};

const THEME_CLASSES: Record<string, ThemeClasses> = {
  saffron: {
    card: "border-primary/15 bg-linear-to-b from-primary/10 to-primary/[0.03]",
    icon: "bg-primary/15 text-primary",
    link: "text-primary",
  },
  green: {
    card: "border-status-success/20 bg-linear-to-b from-status-success/10 to-status-success/[0.03]",
    icon: "bg-status-success/15 text-status-success",
    link: "text-status-success",
  },
  blue: {
    card: "border-accent/15 bg-linear-to-b from-accent/10 to-accent/[0.03]",
    icon: "bg-accent/15 text-accent",
    link: "text-accent",
  },
  neutral: NEUTRAL_THEME,
};

export function categoryTheme(theme: string | undefined): ThemeClasses {
  return (theme ? THEME_CLASSES[theme] : undefined) ?? NEUTRAL_THEME;
}
