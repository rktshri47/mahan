import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getServiceIcon } from "@/lib/service-icon";
import { CONTACT_INFO } from "@/lib/contact";
import { categoryTheme, serviceShortLine, type CategoryGroup } from "@/lib/service-categories";

const VISIBLE_SERVICES = 4;

const FeaturedCategoryCard = ({ group }: { group: CategoryGroup }) => {
  const [expanded, setExpanded] = useState(false);
  const { category, services } = group;
  if (!category) return null;
  const theme = categoryTheme(category.theme);
  const CategoryIcon = getServiceIcon(category.icon);
  const shown = expanded ? services : services.slice(0, VISIBLE_SERVICES);
  const hiddenCount = services.length - shown.length;

  return (
    <article className={`flex flex-col rounded-3xl border p-4 shadow-card sm:p-5 ${theme.card}`}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${theme.icon}`}>
          <CategoryIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="font-heading text-lg font-bold leading-tight text-foreground">{category.title}</h3>
          {category.description && (
            <p className="mt-0.5 font-body text-sm leading-snug text-muted-foreground">{category.description}</p>
          )}
        </div>
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {shown.map((service) => {
          const ServiceIcon = getServiceIcon(service.icon);
          return (
            <li key={service.id}>
              <Link
                to="/service/$serviceId"
                params={{ serviceId: service.id }}
                className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border/70 bg-card px-3 py-2.5 transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <ServiceIcon className={`size-5 shrink-0 ${theme.link}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate font-heading text-sm font-semibold text-foreground">
                    {service.title}
                  </span>
                  <span className="block truncate font-body text-xs text-muted-foreground">
                    {serviceShortLine(service)}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className={`mt-3 inline-flex min-h-11 items-center gap-1 self-start rounded-full px-2 font-body text-sm font-semibold ${theme.link}`}
        >
          View all {services.length} services
          <ChevronDown className="size-4" aria-hidden="true" />
        </button>
      )}

      {category.note && (
        <p className="mt-auto pt-4 font-body text-xs leading-relaxed text-muted-foreground">{category.note}</p>
      )}
    </article>
  );
};

const MoreServices = ({ groups }: { groups: CategoryGroup[] }) => {
  const [open, setOpen] = useState(false);
  if (groups.length === 0) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mt-6">
      <div className="flex justify-center">
        <CollapsibleTrigger className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card px-6 font-body text-sm font-semibold text-foreground transition-colors hover:border-primary/40">
          {open ? "Hide other services" : "More services"}
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="mt-6 space-y-6">
        {groups.map((group) => (
          <div key={group.category?.id ?? "other"}>
            <h3 className="font-heading text-base font-bold text-foreground">
              {group.category?.title ?? "Other services"}
            </h3>
            {group.category?.description && (
              <p className="mt-0.5 font-body text-sm text-muted-foreground">{group.category.description}</p>
            )}
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {group.services.map((service) => {
                const ServiceIcon = getServiceIcon(service.icon);
                return (
                  <li key={service.id}>
                    <Link
                      to="/service/$serviceId"
                      params={{ serviceId: service.id }}
                      className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-primary/40"
                    >
                      <ServiceIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="min-w-0 font-body text-sm font-medium leading-tight text-foreground">
                        {service.title}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
};

const HomeCategories = ({ groups }: { groups: CategoryGroup[] }) => {
  const featured = groups.filter((group) => group.category?.is_featured);
  const others = groups.filter((group) => !group.category?.is_featured);
  // With nothing featured, show every group openly rather than hiding all services behind a button.
  const cards = featured.length > 0 ? featured : groups.filter((group) => group.category);
  const more = featured.length > 0 ? others : groups.filter((group) => !group.category);

  return (
    <section id="services" aria-labelledby="home-services-title" className="scroll-mt-20 bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-5 sm:mb-8">
          <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            More than a service
          </p>
          <h2
            id="home-services-title"
            className="mt-2 font-heading text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl"
          >
            Complete solutions, <span className="text-primary">under one roof.</span>
          </h2>
        </div>

        {groups.length === 0 ? (
          <p className="rounded-3xl border border-border bg-card p-5 font-body text-sm text-muted-foreground">
            Our services are being set up. For any requirement, please{" "}
            <a
              href={CONTACT_INFO.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline"
            >
              chat with us on WhatsApp
            </a>
            .
          </p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {cards.map((group) => (
                <FeaturedCategoryCard key={group.category?.id} group={group} />
              ))}
            </div>
            <MoreServices groups={more} />
          </>
        )}
      </div>
    </section>
  );
};

export default HomeCategories;
