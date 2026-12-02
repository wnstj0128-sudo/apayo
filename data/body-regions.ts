import type { BodyPartId, BodyRegion, AnatomyId } from "@/types/anatomy";
const paired = (key: string, label: string, group: string): BodyRegion[] =>
  ["RIGHT", "LEFT"].map((side) => ({
    id: `BODY_${side}_${key}`,
    label: `${side === "RIGHT" ? "오른쪽" : "왼쪽"} ${label}`,
    group,
    relatedAnatomy: [],
  }));
const regions: BodyRegion[] = [
  {
    id: "BODY_HEAD",
    label: "머리",
    group: "머리·목",
    relatedAnatomy: [],
    aliases: ["두통", "얼굴"],
  },
  ...paired("TEMPLE", "관자놀이", "머리·목"),
  ...paired("NECK", "목", "머리·목"),
  ...paired("SHOULDER", "어깨", "상체"),
  ...paired("ARM", "팔", "상체"),
  ...paired("HAND", "손", "상체"),
  {
    id: "BODY_CHEST",
    label: "가슴",
    group: "몸통",
    relatedAnatomy: [
      "ORGAN_HEART",
      "ORGAN_LUNG_LEFT",
      "ORGAN_LUNG_RIGHT",
      "BONE_RIBS",
    ],
  },
  ...paired("UPPER_ABDOMEN", "상복부", "몸통"),
  ...paired("LOWER_ABDOMEN", "하복부", "몸통"),
  {
    id: "BODY_BACK",
    label: "등",
    group: "몸통",
    relatedAnatomy: ["MUSCLE_TRAPEZIUS_RIGHT", "MUSCLE_TRAPEZIUS_LEFT"],
  },
  {
    id: "BODY_LOWER_BACK",
    label: "허리",
    group: "몸통",
    relatedAnatomy: ["BONE_LUMBAR_SPINE"],
  },
  { id: "BODY_PELVIS", label: "골반", group: "몸통", relatedAnatomy: [] },
  ...paired("THIGH", "허벅지", "하체"),
  ...paired("KNEE", "무릎", "하체"),
  ...paired("LOWER_LEG", "종아리", "하체"),
  ...paired("FOOT", "발", "하체"),
];
export const BODY_REGIONS: BodyRegion[] = regions.map((region) => {
  const links: Partial<Record<BodyPartId, AnatomyId[]>> = {
    BODY_RIGHT_UPPER_ABDOMEN: [
      "ORGAN_LIVER",
      "ORGAN_GALLBLADDER",
      "ORGAN_DUODENUM",
      "ORGAN_COLON",
      "MUSCLE_ABDOMINAL_WALL",
      "BONE_RIBS",
    ],
    BODY_LEFT_UPPER_ABDOMEN: ["ORGAN_STOMACH", "ORGAN_SPLEEN"],
    BODY_RIGHT_LOWER_ABDOMEN: [
      "ORGAN_APPENDIX",
      "ORGAN_COLON",
      "MUSCLE_ABDOMINAL_WALL",
    ],
  };
  return {
    ...region,
    relatedAnatomy: links[region.id as BodyPartId] ?? region.relatedAnatomy,
  };
});
export const bodyRegionById = Object.fromEntries(
  BODY_REGIONS.map((region) => [region.id, region]),
) as Record<BodyPartId, BodyRegion>;
export function toggleRegion(
  current: BodyPartId[],
  id: BodyPartId,
): BodyPartId[] {
  return current.includes(id)
    ? current.filter((item) => item !== id)
    : [...current, id];
}
export function searchRegions(query: string) {
  const q = query.trim().replace(/\s/g, "");
  return BODY_REGIONS.filter((region) =>
    [region.label, ...(region.aliases ?? [])].some((label) =>
      label.replace(/\s/g, "").includes(q),
    ),
  );
}
