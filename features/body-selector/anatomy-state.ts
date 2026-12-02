import type { LayerId, LayerState, QualityLevel } from "@/types/anatomy";
export function activateLayer(layers: LayerState, active: LayerId): LayerState {
  return Object.fromEntries(
    Object.entries(layers).map(([id, value]) => [
      id,
      { ...value, visible: id === active },
    ]),
  ) as LayerState;
}
export function selectAutoQuality({
  width,
  saveData = false,
  deviceMemory = 8,
}: {
  width: number;
  saveData?: boolean;
  deviceMemory?: number;
}): QualityLevel {
  if (saveData || deviceMemory <= 2 || width <= 700) return "low";
  return width <= 1100 || deviceMemory <= 4 ? "medium" : "high";
}
