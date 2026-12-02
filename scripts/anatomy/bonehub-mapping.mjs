const terms = {
  CALCANEUS: "종골", CUBOID: "입방골", INTERMEDIATE_CUNEIFORM: "중간쐐기뼈",
  LATERAL_CUNEIFORM: "가쪽쐐기뼈", MEDIAL_CUNEIFORM: "안쪽쐐기뼈",
  NAVICULAR: "발 주상골", TALUS: "거골", CAPITATE: "유두골", HAMATE: "유구골",
  LUNATE: "월상골", PISIFORM: "두상골", SCAPHOID: "손 주상골",
  TRAPEZIUM: "대능형골", TRAPEZOID: "소능형골", TRIQUETRUM: "삼각골",
  FEMUR: "대퇴골", FIBULA: "비골", HIP: "볼기뼈", PATELLA: "슬개골", TIBIA: "경골",
  CLAVICLE: "쇄골", HUMERUS: "상완골", RADIUS: "요골", SCAPULA: "견갑골", ULNA: "척골",
  SKULL_CRANIAL_MAXILLA: "두개골·상악골", SKULL_MANDIBLE: "하악골",
  SACRUM: "천골·미골", STERNUM: "흉골",
};
const replacements = {
  HIP: "HIP_BONE", TRIQUETRUM: "TRIQUETRAL", NAVICULAR: "NAVICULAR_BONE_OF_FOOT",
  CUBOID: "CUBOID_BONE", INTERMEDIATE_CUNEIFORM: "INTERMEDIATE_CUNEIFORM_BONE",
  LATERAL_CUNEIFORM: "LATERAL_CUNEIFORM_BONE", MEDIAL_CUNEIFORM: "MEDIAL_CUNEIFORM_BONE",
  SKULL_CRANIAL_MAXILLA: "CRANIUM_MAXILLA", SKULL_MANDIBLE: "MANDIBLE", SACRUM: "SACRUM_COCCYX",
};
const ordinals = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH"];

export function bonehubMapping(file) {
  const name = file.path.split("/").at(-1).replace(/\.stl$/, "");
  const group = file.path.split("/").at(-2);
  const side = name.endsWith("_LEFT") ? "LEFT" : name.endsWith("_RIGHT") ? "RIGHT" : null;
  const key = side ? name.slice(0, -side.length - 1) : name;
  let id = `BONE_${replacements[key] ?? key}${side ? `_${side}` : ""}`;
  let label = terms[key];
  let region = "BODY_CHEST", parentId = "BONE_GROUP_TORSO";
  if (group.startsWith("FOOT")) region = `BODY_${side}_FOOT`;
  if (group.startsWith("HAND")) region = `BODY_${side}_HAND`;
  if (group.startsWith("UPPER_EXTREMITY")) region = `BODY_${side}_${["CLAVICLE", "SCAPULA"].includes(key) ? "SHOULDER" : "ARM"}`;
  if (group.startsWith("LOWER_EXTREMITY")) region = key === "HIP" ? "BODY_PELVIS" : `BODY_${side}_${key === "FEMUR" ? "THIGH" : key === "PATELLA" ? "KNEE" : "LOWER_LEG"}`;
  if (/HAND|UPPER_EXTREMITY/.test(group)) parentId = "BONE_GROUP_UPPER_LIMB";
  if (/FOOT|LOWER_EXTREMITY/.test(group)) parentId = "BONE_GROUP_LOWER_LIMB";
  if (group === "SKULL") { region = "BODY_HEAD"; parentId = "BONE_GROUP_HEAD_NECK"; }
  if (key === "SACRUM") region = "BODY_PELVIS";
  let match;
  if ((match = key.match(/^VERTEBRA_([CTL])(\d+)$/))) {
    const labels = { C: ["경추", "CERVICAL"], T: ["흉추", "THORACIC"], L: ["요추", "LUMBAR"] };
    id = `BONE_${match[1]}${match[2]}`;
    label = `${match[1]}${match[2]} ${labels[match[1]][0]}`;
    parentId = `BONE_${labels[match[1]][1]}_SPINE`;
    region = match[1] === "C" ? "BODY_LEFT_NECK" : match[1] === "T" ? "BODY_BACK" : "BODY_LOWER_BACK";
  } else if ((match = key.match(/^RIB_(\d+)$/))) {
    id = `BONE_RIB_${side}_${match[1].padStart(2, "0")}`;
    label = `${match[1]}번 갈비뼈`;
  } else if ((match = key.match(/^(METACARPAL|METATARSAL)_(\d)$/))) {
    id = `BONE_${ordinals[Number(match[2]) - 1]}_${match[1]}_BONE_${side}`;
    label = `${match[2]}번 ${match[1] === "METACARPAL" ? "중수골" : "중족골"}`;
  } else if ((match = key.match(/^PHALANGE_(HAND|FOOT)_(\d)$/))) {
    id = `BONE_PHALANGES_${match[1]}_${match[2]}_${side}`;
    label = `${match[2]}번 ${match[1] === "HAND" ? "손가락뼈" : "발가락뼈"} 묶음`;
  }
  if (!label) throw new Error(`Unmapped bone: ${name}`);
  return {
    id, name, file: file.path, layer: "skeleton", system: "skeletal", parentId,
    side: side?.toLowerCase() ?? "center",
    displayNameKo: `${side === "LEFT" ? "왼쪽 " : side === "RIGHT" ? "오른쪽 " : ""}${label}`,
    displayNameEn: name.toLowerCase().replaceAll("_", " "),
    bodyRegions: key.startsWith("VERTEBRA_C") ? ["BODY_LEFT_NECK", "BODY_RIGHT_NECK"] : [region],
  };
}
