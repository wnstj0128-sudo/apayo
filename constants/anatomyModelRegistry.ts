import type {
  AnatomyModelAsset,
  Gender,
  LayerId,
  QualityLevel,
} from "@/types/anatomy";
import manifest from "@/public/models/anatomy/anatomy-manifest.json";
export const ANATOMY_MODEL_REGISTRY = manifest.models as Record<
  Gender,
  Record<LayerId, AnatomyModelAsset>
>;
export const ANATOMY_RESOURCES = {
  dracoDecoderPath: "/decoders/draco/",
  ktx2TranscoderPath: "/decoders/basis/",
};
export function resolveModel(
  gender: Gender,
  layer: LayerId,
  quality: QualityLevel,
) {
  const asset = ANATOMY_MODEL_REGISTRY[gender][layer];
  return asset.status === "ready"
    ? { asset, variant: asset.variants[quality] }
    : null;
}
