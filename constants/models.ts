import type { LayerId, LayerState } from "@/types/anatomy";
export const INITIAL_LAYERS: LayerState = {
  skin: { visible: true, opacity: 1 },
  muscle: { visible: false, opacity: 1 },
  skeleton: { visible: false, opacity: 1 },
  organs: { visible: false, opacity: 1 },
};
export const LAYER_LABELS: Record<LayerId, string> = {
  skin: "피부",
  muscle: "근육",
  skeleton: "골격",
  organs: "장기",
};
