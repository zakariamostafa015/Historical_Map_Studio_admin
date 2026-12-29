import { Building2, Droplet, Flag, Landmark, Mountain, Triangle } from "lucide-react";
import { locationGlyph } from "./location-glyph";

const glyphIcons = { settlement: Building2, mountain: Mountain, monument: Landmark, cave: Triangle, water: Droplet, site: Flag };

export function LocationSymbol({ category }: { category: string }) {
  const Icon = glyphIcons[locationGlyph(category)];
  return <span className="atlas-place-symbol"><Icon aria-hidden="true" /></span>;
}
