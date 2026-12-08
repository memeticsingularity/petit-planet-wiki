import {
  Armchair,
  BookOpen,
  Box,
  Bug,
  Fish,
  Flower2,
  Package,
  Shell,
  Shirt,
  Soup,
  Sparkles,
  Sprout,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  sprout: Sprout,
  bug: Bug,
  bowl: Soup,
  utensils: UtensilsCrossed,
  armchair: Armchair,
  shirt: Shirt,
  box: Box,
  package: Package,
  fish: Fish,
  shell: Shell,
  flower: Flower2,
  book: BookOpen,
};

/** 后端只存 icon key，前端在此集中映射成图标。 */
export function CategoryIcon({
  name,
  size = 24,
  strokeWidth = 1.7,
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}
