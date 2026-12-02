import type {
  AnatomyId,
  AnatomyStructure,
  BodyPartId,
  LayerId,
} from "@/types/anatomy";
import { BODY_REGIONS } from "./body-regions";
import generated from "./generated/anatomy-structures.json";
const structure = (
  id: AnatomyId,
  ko: string,
  en: string,
  layer: LayerId,
  regions: BodyPartId[],
  side: AnatomyStructure["side"] = "center",
): AnatomyStructure => ({
  id,
  meshName: id,
  meshAliases: [],
  system:
    layer === "skin"
      ? "integumentary"
      : layer === "muscle"
        ? "muscular"
        : layer === "skeleton"
          ? "skeletal"
          : "digestive",
  parentId: null,
  gender: ["male", "female"],
  selectable: layer === "skin",
  defaultVisible: true,
  source: [],
  displayNameKo: ko,
  displayNameEn: en,
  layer,
  side,
  bodyRegions: regions,
});
function pair(
  prefix: "MUSCLE" | "BONE" | "ORGAN",
  key: string,
  ko: string,
  en: string,
  layer: LayerId,
  region: string,
): AnatomyStructure[] {
  return (["RIGHT", "LEFT"] as const).map((side) =>
    structure(
      `${prefix}_${key}_${side}`,
      `${side === "RIGHT" ? "오른쪽" : "왼쪽"} ${ko}`,
      `${side === "RIGHT" ? "Right" : "Left"} ${en}`,
      layer,
      [`BODY_${side}_${region}`],
      side === "RIGHT" ? "right" : "left",
    ),
  );
}
const muscles: AnatomyStructure[] = [
  ...pair(
    "MUSCLE",
    "PECTORALIS_MAJOR",
    "대흉근",
    "Pectoralis major",
    "muscle",
    "SHOULDER",
  ).map((s) => ({ ...s, bodyRegions: ["BODY_CHEST" as BodyPartId] })),
  ...pair("MUSCLE", "DELTOID", "삼각근", "Deltoid", "muscle", "SHOULDER"),
  ...pair("MUSCLE", "TRAPEZIUS", "승모근", "Trapezius", "muscle", "NECK"),
  ...pair(
    "MUSCLE",
    "LATISSIMUS_DORSI",
    "광배근",
    "Latissimus dorsi",
    "muscle",
    "SHOULDER",
  ).map((s) => ({ ...s, bodyRegions: ["BODY_BACK" as BodyPartId] })),
  ...pair(
    "MUSCLE",
    "RECTUS_ABDOMINIS",
    "복직근",
    "Rectus abdominis",
    "muscle",
    "UPPER_ABDOMEN",
  ),
  ...pair(
    "MUSCLE",
    "EXTERNAL_OBLIQUE",
    "외복사근",
    "External oblique",
    "muscle",
    "LOWER_ABDOMEN",
  ),
  ...pair("MUSCLE", "BICEPS", "상완이두근", "Biceps brachii", "muscle", "ARM"),
  ...pair(
    "MUSCLE",
    "TRICEPS",
    "상완삼두근",
    "Triceps brachii",
    "muscle",
    "ARM",
  ),
  ...pair(
    "MUSCLE",
    "FOREARM_GROUP",
    "전완근군",
    "Forearm muscle group",
    "muscle",
    "ARM",
  ),
  ...pair(
    "MUSCLE",
    "QUADRICEPS",
    "대퇴사두근",
    "Quadriceps",
    "muscle",
    "THIGH",
  ),
  ...pair("MUSCLE", "HAMSTRINGS", "햄스트링", "Hamstrings", "muscle", "THIGH"),
  ...pair("MUSCLE", "GLUTEUS", "둔근", "Gluteus", "muscle", "THIGH"),
  ...pair(
    "MUSCLE",
    "GASTROCNEMIUS",
    "비복근",
    "Gastrocnemius",
    "muscle",
    "LOWER_LEG",
  ),
  ...pair(
    "MUSCLE",
    "TIBIALIS_ANTERIOR",
    "전경골근",
    "Tibialis anterior",
    "muscle",
    "LOWER_LEG",
  ),
];
const bones: AnatomyStructure[] = [
  structure("BONE_SKULL", "두개골", "Skull", "skeleton", ["BODY_HEAD"]),
  structure("BONE_CERVICAL_SPINE", "경추", "Cervical spine", "skeleton", [
    "BODY_RIGHT_NECK",
    "BODY_LEFT_NECK",
  ]),
  structure("BONE_THORACIC_SPINE", "흉추", "Thoracic spine", "skeleton", [
    "BODY_BACK",
  ]),
  structure("BONE_LUMBAR_SPINE", "요추", "Lumbar spine", "skeleton", [
    "BODY_LOWER_BACK",
  ]),
  structure("BONE_RIB_CAGE", "흉곽", "Rib cage", "skeleton", [
    "BODY_CHEST",
    "BODY_BACK",
  ]),
  structure("BONE_STERNUM", "흉골", "Sternum", "skeleton", ["BODY_CHEST"]),
  structure("BONE_PELVIS", "골반뼈", "Pelvis", "skeleton", ["BODY_PELVIS"]),
  ...pair("BONE", "CLAVICLE", "쇄골", "Clavicle", "skeleton", "SHOULDER"),
  ...pair("BONE", "SCAPULA", "견갑골", "Scapula", "skeleton", "SHOULDER"),
  ...pair("BONE", "HUMERUS", "상완골", "Humerus", "skeleton", "ARM"),
  ...pair("BONE", "RADIUS", "요골", "Radius", "skeleton", "ARM"),
  ...pair("BONE", "ULNA", "척골", "Ulna", "skeleton", "ARM"),
  ...pair("BONE", "FEMUR", "대퇴골", "Femur", "skeleton", "THIGH"),
  ...pair("BONE", "PATELLA", "슬개골", "Patella", "skeleton", "KNEE"),
  ...pair("BONE", "TIBIA", "경골", "Tibia", "skeleton", "LOWER_LEG"),
  ...pair("BONE", "FIBULA", "비골", "Fibula", "skeleton", "LOWER_LEG"),
];
const organs: AnatomyStructure[] = [
  structure("ORGAN_BRAIN", "뇌", "Brain", "organs", ["BODY_HEAD"]),
  structure("ORGAN_HEART", "심장", "Heart", "organs", ["BODY_CHEST"]),
  structure(
    "ORGAN_LUNG_LEFT",
    "왼쪽 폐",
    "Left lung",
    "organs",
    ["BODY_CHEST"],
    "left",
  ),
  structure(
    "ORGAN_LUNG_RIGHT",
    "오른쪽 폐",
    "Right lung",
    "organs",
    ["BODY_CHEST"],
    "right",
  ),
  structure("ORGAN_LIVER", "간", "Liver", "organs", [
    "BODY_RIGHT_UPPER_ABDOMEN",
  ]),
  structure("ORGAN_GALLBLADDER", "담낭", "Gallbladder", "organs", [
    "BODY_RIGHT_UPPER_ABDOMEN",
  ]),
  structure("ORGAN_STOMACH", "위", "Stomach", "organs", [
    "BODY_LEFT_UPPER_ABDOMEN",
  ]),
  structure("ORGAN_PANCREAS", "췌장", "Pancreas", "organs", [
    "BODY_LEFT_UPPER_ABDOMEN",
    "BODY_RIGHT_UPPER_ABDOMEN",
  ]),
  structure(
    "ORGAN_SPLEEN",
    "비장",
    "Spleen",
    "organs",
    ["BODY_LEFT_UPPER_ABDOMEN"],
    "left",
  ),
  structure(
    "ORGAN_KIDNEY_LEFT",
    "왼쪽 신장",
    "Left kidney",
    "organs",
    ["BODY_LEFT_UPPER_ABDOMEN", "BODY_LOWER_BACK"],
    "left",
  ),
  structure(
    "ORGAN_KIDNEY_RIGHT",
    "오른쪽 신장",
    "Right kidney",
    "organs",
    ["BODY_RIGHT_UPPER_ABDOMEN", "BODY_LOWER_BACK"],
    "right",
  ),
  structure("ORGAN_SMALL_INTESTINE", "소장", "Small intestine", "organs", [
    "BODY_LEFT_LOWER_ABDOMEN",
    "BODY_RIGHT_LOWER_ABDOMEN",
  ]),
  structure("ORGAN_LARGE_INTESTINE", "대장", "Large intestine", "organs", [
    "BODY_LEFT_LOWER_ABDOMEN",
    "BODY_RIGHT_LOWER_ABDOMEN",
  ]),
  structure("ORGAN_BLADDER", "방광", "Bladder", "organs", ["BODY_PELVIS"]),
];
const LEGACY_STRUCTURES: AnatomyStructure[] = [
  ...BODY_REGIONS.map((region) =>
    structure(
      region.id,
      region.label,
      region.id.slice(5).toLowerCase().replaceAll("_", " "),
      "skin",
      [region.id],
      region.id.includes("_RIGHT_")
        ? "right"
        : region.id.includes("_LEFT_")
          ? "left"
          : "center",
    ),
  ),
  ...muscles,
  ...bones,
  ...organs,
];
const combined = new Map(LEGACY_STRUCTURES.map((s) => [s.id, s]));
for (const entry of generated as unknown as AnatomyStructure[])
  combined.set(entry.id, entry);
const groupLabels: Record<string, string> = {
  HEAD_NECK: "머리·목",
  LOWER_LIMB: "하지",
  UPPER_LIMB: "상지",
  TORSO: "몸통",
  DIGESTIVE: "소화기",
  RESPIRATORY: "호흡기",
  URINARY: "비뇨기",
  ENDOCRINE: "내분비",
  NERVOUS: "뇌",
  CARDIAC: "심장",
  LYMPHATIC: "비장",
  REPRODUCTIVE: "여성 생식기",
  BREAST: "유방",
};
for (const entry of [...combined.values()])
  if (entry.parentId && !combined.has(entry.parentId)) {
    const key = entry.parentId.split("_GROUP_")[1] ?? entry.parentId;
    combined.set(entry.parentId, {
      ...structure(
        entry.parentId,
        groupLabels[key] ?? (entry.parentId === "ORGAN_CECUM" ? "맹장" : key),
        key,
        entry.layer,
        [],
      ),
      system: entry.system,
      selectable: false,
    });
  }
export const ANATOMY_STRUCTURES = [...combined.values()];
export const anatomyById = Object.fromEntries(
  ANATOMY_STRUCTURES.map((s) => [s.id, s]),
) as Record<AnatomyId, AnatomyStructure>;
const aliasIndex = new Map<string, AnatomyId | null>();
for (const structure of ANATOMY_STRUCTURES.filter((s) => s.selectable))
  for (const alias of [structure.meshName, ...structure.meshAliases]) {
    const key = structure.layer + ":" + alias.toLowerCase();
    const existing = aliasIndex.get(key);
    aliasIndex.set(
      key,
      existing === undefined || existing === structure.id ? structure.id : null,
    );
  }
export function resolveAnatomyId(
  meshName: string,
  extras: Record<string, unknown>,
  layer: LayerId,
  meshMap?: Record<string, AnatomyId>,
): AnatomyId | null {
  const candidate =
    meshMap?.[meshName] ?? extras.anatomyId ?? extras.bodyPartId ?? meshName;
  if (typeof candidate !== "string") return null;
  const structure =
    anatomyById[candidate as AnatomyId] ??
    anatomyById[
      aliasIndex.get(layer + ":" + candidate.toLowerCase()) as AnatomyId
    ];
  return structure?.layer === layer && structure.selectable
    ? structure.id
    : null;
}
export function toggleAnatomySelection(ids: AnatomyId[], id: AnatomyId) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
}
export function anatomyPath(id: AnatomyId): string[] {
  const names: string[] = [];
  const seen = new Set<AnatomyId>();
  let current: AnatomyStructure | undefined = anatomyById[id];
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.displayNameKo);
    current = current.parentId ? anatomyById[current.parentId] : undefined;
  }
  return names;
}
export function searchAnatomy(
  query: string,
  layer: LayerId,
  gender?: import("@/types/anatomy").Gender,
) {
  const q = query.toLocaleLowerCase().replace(/\s/g, "");
  return ANATOMY_STRUCTURES.filter(
    (s) =>
      s.layer === layer &&
      s.selectable &&
      (!gender || s.gender.includes(gender)) &&
      [
        s.displayNameKo,
        s.displayNameEn,
        s.id,
        ...s.meshAliases,
        ...anatomyPath(s.id),
      ].some((text) => text.toLocaleLowerCase().replace(/\s/g, "").includes(q)),
  );
}
