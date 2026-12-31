import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { getServiceIcon } from "@/lib/service-icon";
import { serviceCatalogueQuery, serviceShortLine } from "@/lib/service-categories";

interface ServiceSelectorProps {
  selectedService?: string;
  onServiceSelect: (serviceId: string) => void;
}

const ServiceSelector = ({ selectedService, onServiceSelect }: ServiceSelectorProps) => {
  const { data: groups, isPending, isError } = useQuery(serviceCatalogueQuery);

  if (isPending) {
    return <p className="mb-8 text-center font-body text-muted-foreground">Loading services...</p>;
  }
  if (isError) {
    return (
      <p className="mb-8 text-center font-body text-muted-foreground">
        Services could not be loaded. Please refresh the page.
      </p>
    );
  }
  if (groups.length === 0) {
    return <p className="mb-8 text-center font-body text-muted-foreground">No services are available right now.</p>;
  }

  return (
    <div className="mb-8 space-y-8">
      {groups.map((group) => (
        <section key={group.category?.id ?? "other"}>
          <h2 className="font-heading text-lg font-bold text-foreground">
            {group.category?.title ?? "Other services"}
          </h2>
          {group.category?.description && (
            <p className="mt-0.5 font-body text-sm text-muted-foreground">{group.category.description}</p>
          )}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {group.services.map((service) => {
              const Icon = getServiceIcon(service.icon);
              const isSelected = selectedService === service.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onServiceSelect(service.id)}
                  className={cn(
                    "grid min-h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/50",
                    isSelected && "border-primary ring-2 ring-primary",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-full",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-primary-light text-primary",
                    )}
                  >
                    {isSelected ? <Check className="size-5" /> : <Icon className="size-5" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-heading text-sm font-semibold text-foreground">{service.title}</span>
                    <span className="block truncate font-body text-xs text-muted-foreground">
                      {serviceShortLine(service)}
                    </span>
                    <span className="block font-body text-xs font-semibold text-accent">{service.price_range}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};

export default ServiceSelector;
