"use client";
import { resolveModel } from "@/constants/anatomyModelRegistry";
import type {
  AnatomyId,
  Gender,
  LayerId,
  LayerState,
  QualityLevel,
  ModelBounds,
} from "@/types/anatomy";
import { AnatomyAssetLayer } from "./AnatomyAssetLayer";
/** Static layers share a renderer; skin is never recolored to stand in for anatomy. */
export function HumanModel({
  gender,
  layers,
  quality,
  selected,
  onToggle,
  onHover,
  onReady,
  reducedMotion,
  isolatedIds,
}: {
  gender: Gender;
  layers: LayerState;
  quality: QualityLevel;
  selected: AnatomyId[];
  onToggle: (id: AnatomyId) => void;
  onHover: (id: AnatomyId | null) => void;
  onReady: (url: string, bounds: ModelBounds) => void;
  reducedMotion: boolean;
  isolatedIds?: AnatomyId[];
}) {
  return (
    <group>
      {(Object.keys(layers) as LayerId[])
        .filter((id) => layers[id].visible)
        .map((id) => {
          const resolved = resolveModel(gender, id, quality);
          return resolved ? (
            <AnatomyAssetLayer
              key={`${gender}-${id}-${quality}`}
              {...resolved}
              opacity={layers[id].opacity}
              selected={selected}
              onToggle={onToggle}
              onHover={onHover}
              onReady={onReady}
              reducedMotion={reducedMotion}
              isolatedIds={isolatedIds}
            />
          ) : null;
        })}
    </group>
  );
}
