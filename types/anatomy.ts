export type Gender = "male" | "female";
export type BodyPartId = `BODY_${string}`;
export type AnatomyId =
  BodyPartId | `MUSCLE_${string}` | `BONE_${string}` | `ORGAN_${string}`;
export type LayerId = "skin" | "muscle" | "skeleton" | "organs";
export type FutureLayerId = LayerId | "vascular" | "nervous" | "lymphatic";
export type LayerState = Record<LayerId, { visible: boolean; opacity: number }>;
export interface BodyRegion {
  id: BodyPartId;
  label: string;
  group: string;
  relatedAnatomy: AnatomyId[];
  aliases?: string[];
}
export type QualityLevel = "high" | "medium" | "low";
export type QualityPreference = QualityLevel | "auto";
export interface ModelBounds {
  min: [number, number, number];
  max: [number, number, number];
}
export type AnatomySide = "left" | "right" | "center";
export interface AnatomyStructure {
  id: AnatomyId;
  meshName: string;
  meshAliases: string[];
  system: string;
  parentId: AnatomyId | null;
  gender: Gender[];
  selectable: boolean;
  defaultVisible: boolean;
  source: {
    dataset: string;
    author: string;
    license: string;
    concept?: string | null;
    file?: string;
  }[];
  centers?: Partial<Record<Gender, number[]>>;
  layer: LayerId;
  side: AnatomySide;
  displayNameKo: string;
  displayNameEn: string;
  /** Educational spatial relationship only; never an inferred clinical symptom. */
  bodyRegions: BodyPartId[];
}
export interface ModelVariant {
  url: string;
  triangles?: number;
  bytes?: number;
  meshes?: number;
  structureIds?: string[];
  sha256?: string;
  uncompressedBytes?: number;
}
interface ModelDefinition {
  layer: LayerId;
  gender: Gender;
  label: string;
  /** mesh.name or glTF extras.anatomyId → stable registered structure. */
  meshMap?: Record<string, AnatomyId>;
  material: "skin-pbr" | "source";
  transform?: {
    position?: [number, number, number];
    rotation?: [number, number, number];
    scale?: number;
  };
  provenance: string;
  coverage?: "reference" | "partial";
  coverageNote?: string;
}
export type AnatomyModelAsset = ModelDefinition &
  (
    | {
        status: "ready";
        variants: Record<QualityLevel, ModelVariant>;
        missingReason?: never;
      }
    | { status: "missing"; variants?: never; missingReason: string }
  );
export interface AnatomySelection {
  id: AnatomyId;
  layer: LayerId;
}
