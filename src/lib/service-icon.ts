import * as LucideIcons from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Convert an icon name stored with a service (e.g. "Sparkles", "Wrench")
 * to its Lucide component, falling back to a help icon.
 */
export function getServiceIcon(iconName: string): LucideIcon {
  if (!iconName) return LucideIcons.HelpCircle;
  const formatted = iconName.charAt(0).toUpperCase() + iconName.slice(1);
  const icon = (LucideIcons as unknown as Record<string, LucideIcon | undefined>)[formatted];
  return icon ?? LucideIcons.HelpCircle;
}
