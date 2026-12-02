import { readFile } from "node:fs/promises";
export const organDefinitions = [
  ["BRAIN", "뇌", "brain", "FMA50801", "nervous"],
  ["THYROID", "갑상샘", "thyroid", "FMA9603", "endocrine"],
  ["TRACHEA", "기관", "trachea", "FMA7394", "respiratory"],
  ["ESOPHAGUS", "식도", "esophagus", "FMA7131", "digestive"],
  ["HEART", "심장", "heart", "FMA7088", "cardiac"],
  ["LUNG_RIGHT", "오른쪽 폐", "right lung", "FMA7309", "respiratory"],
  ["LUNG_LEFT", "왼쪽 폐", "left lung", "FMA7310", "respiratory"],
  [
    "BRONCHUS_RIGHT",
    "오른쪽 주기관지",
    "right main bronchus",
    "FMA7395",
    "respiratory",
  ],
  [
    "BRONCHUS_LEFT",
    "왼쪽 주기관지",
    "left main bronchus",
    "FMA7396",
    "respiratory",
  ],
  ["DIAPHRAGM", "가로막", "diaphragm", "FMA13295", "respiratory"],
  ["LIVER", "간", "liver", "FMA7197", "digestive"],
  ["GALLBLADDER", "담낭", "gallbladder", "FMA7202", "digestive"],
  ["STOMACH", "위", "stomach", "FMA7148", "digestive"],
  ["PANCREAS", "췌장", "pancreas", "FMA7198", "digestive"],
  ["SPLEEN", "비장", "spleen", "FMA7196", "lymphatic"],
  ["KIDNEY_RIGHT", "오른쪽 신장", "right kidney", "FMA7204", "urinary"],
  ["KIDNEY_LEFT", "왼쪽 신장", "left kidney", "FMA7205", "urinary"],
  [
    "ADRENAL_RIGHT",
    "오른쪽 부신",
    "right adrenal gland",
    "FMA15629",
    "endocrine",
  ],
  ["ADRENAL_LEFT", "왼쪽 부신", "left adrenal gland", "FMA15630", "endocrine"],
  ["DUODENUM", "십이지장", "duodenum", "FMA7206", "digestive"],
  ["JEJUNUM", "공장", "jejunum", "FMA7207", "digestive"],
  ["ILEUM", "회장", "ileum", "FMA7208", "digestive"],
  ["CECUM", "맹장", "cecum", "FMA14541", "digestive"],
  ["APPENDIX", "충수", "appendix", "FMA14542", "digestive"],
  ["ASCENDING_COLON", "상행결장", "ascending colon", "FMA14545", "digestive"],
  ["TRANSVERSE_COLON", "횡행결장", "transverse colon", "FMA14546", "digestive"],
  ["DESCENDING_COLON", "하행결장", "descending colon", "FMA14547", "digestive"],
  ["SIGMOID_COLON", "구불결장", "sigmoid colon", "FMA14548", "digestive"],
  ["RECTUM", "직장", "rectum", "FMA14544", "digestive"],
  ["BLADDER", "방광", "urinary bladder", "FMA15900", "urinary"],
  ["COLON", "대장", "colon (unsegmented source)", "FMA14543nsn", "digestive"],
  [
    "BRONCHIAL_TREE",
    "기관지",
    "bronchial tree (unsegmented source)",
    "FMA7409",
    "respiratory",
  ],
];
const terms = {
  temporalis: "측두근",
  masseter: "교근",
  sternocleidomastoid: "흉쇄유돌근",
  deltoid: "삼각근",
  supraspinatus: "극상근",
  infraspinatus: "극하근",
  subscapularis: "견갑하근",
  "teres minor": "소원근",
  "teres major": "대원근",
  "pectoralis major": "대흉근",
  "pectoralis minor": "소흉근",
  "serratus anterior": "전거근",
  trapezius: "승모근",
  "latissimus dorsi": "광배근",
  "rhomboid major": "대능형근",
  "rhomboid minor": "소능형근",
  "erector spinae": "척추기립근",
  "biceps brachii": "상완이두근",
  brachialis: "상완근",
  "triceps brachii": "상완삼두근",
  "rectus abdominis": "복직근",
  "external oblique": "외복사근",
  "internal oblique": "내복사근",
  "gluteus maximus": "대둔근",
  "gluteus medius": "중둔근",
  "gluteus minimus": "소둔근",
  "rectus femoris": "대퇴직근",
  "vastus lateralis": "외측광근",
  "vastus medialis": "내측광근",
  "vastus intermedius": "중간광근",
  "biceps femoris": "대퇴이두근",
  semitendinosus: "반건양근",
  semimembranosus: "반막양근",
  "adductor magnus": "대내전근",
  "adductor longus": "장내전근",
  "adductor brevis": "단내전근",
  gastrocnemius: "비복근",
  soleus: "가자미근",
  "tibialis anterior": "전경골근",
  sartorius: "봉공근",
  gracilis: "박근",
  clavicle: "쇄골",
  scapula: "견갑골",
  humerus: "상완골",
  radius: "요골",
  ulna: "척골",
  femur: "대퇴골",
  patella: "슬개골",
  tibia: "경골",
  fibula: "비골",
  sacrum: "천골",
  coccyx: "미골",
  mandible: "하악골",
  sternum: "흉골",
  manubrium: "흉골병",
  ilium: "장골",
  ischium: "좌골",
  pubis: "치골",
  "hip bone": "볼기뼈",
};
const ordinals = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
];
export const slug = (s) =>
  s
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
export function canonical(name, layer) {
  let en = name
    .toLowerCase()
    .replace(/^vh_f_|^allen_/, "")
    .replaceAll("_", " ")
    .replace(/\s+/g, " ")
    .trim();
  const side = /\bright\b| r$/.test(en)
    ? "right"
    : /\bleft\b| l$/.test(en)
      ? "left"
      : "center";
  let base = en
    .replace(/\b(right|left)\b/g, "")
    .replace(/ [rl]$/, "")
    .replace(/\s+/g, " ")
    .trim();
  let key, ko;
  const vertebra = base.match(/(cervical|thoracic|lumbar) vertebra(?: (\d+))?/);
  if (vertebra && !/disk|nucleus|joint/.test(base)) {
    const number =
      vertebra[2] ?? ordinals.findIndex((n) => base.startsWith(n + " ")) + 1;
    if (number > 0) {
      key = vertebra[1][0].toUpperCase() + number;
      ko = `${key} ${vertebra[1] === "cervical" ? "경추" : vertebra[1] === "thoracic" ? "흉추" : "요추"}`;
    }
  }
  if (base === "atlas") {
    key = "C1";
    ko = "C1 경추";
  }
  if (base === "axis") {
    key = "C2";
    ko = "C2 경추";
  }
  const rib = base.match(/^(\w+) rib$/);
  if (rib && ordinals.includes(rib[1])) {
    key = `RIB_${side.toUpperCase()}_${String(ordinals.indexOf(rib[1]) + 1).padStart(2, "0")}`;
    ko = `${side === "right" ? "오른쪽" : "왼쪽"} ${ordinals.indexOf(rib[1]) + 1}번 늑골`;
  }
  for (const [part, keyPart, label] of [
    ["clavicular", "ANTERIOR", "앞부분"],
    ["acromial", "MIDDLE", "중간부분"],
    ["spinal", "POSTERIOR", "뒷부분"],
  ])
    if (base === `${part} part of deltoid`) {
      key = `DELTOID_${keyPart}`;
      ko = `삼각근 ${label}`;
    }
  if (!key) {
    key = slug(base);
    ko = terms[base];
    if (!ko)
      for (const [term, label] of Object.entries(terms)) {
        if (base.endsWith(" of " + term)) {
          const part = base.slice(0, -term.length - 4);
          const translated = {
            "long head": "긴갈래",
            "short head": "짧은갈래",
            "medial head": "안쪽갈래",
            "lateral head": "가쪽갈래",
            "clavicular part": "빗장부분",
            "sternocostal part": "복장갈비부분",
            "abdominal part": "배부분",
            "ascending part": "오름부분",
            "descending part": "내림부분",
            "transverse part": "가로부분",
          }[part];
          if (translated) ko = label + " " + translated;
          break;
        }
      }
  }

  if (side !== "center" && !key.includes(side.toUpperCase())) {
    key += "_" + side.toUpperCase();
    if (ko) ko = (side === "right" ? "오른쪽 " : "왼쪽 ") + ko;
  }
  return {
    id: `${layer === "muscle" ? "MUSCLE" : "BONE"}_${key}`,
    displayNameKo:
      ko ?? name.replace(/^VH_F_|^Allen_/, "").replaceAll("_", " "),
    displayNameEn: name.replace(/^VH_F_|^Allen_/, "").replaceAll("_", " "),
    side,
  };
}
export async function maleMapping(root) {
  const dir = root + "assets/anatomy-raw/bodyparts3d-v3/";
  const groups = new Map();
  for (const line of (await readFile(dir + "composite_parts.txt", "utf8"))
    .trim()
    .split(/\r?\n/)
    .slice(1)) {
    const [id, , child] = line.split("\t");
    if (!groups.has(id)) groups.set(id, new Set([id]));
    groups.get(id).add(child);
  }
  const contains = (group, id) => group === id || groups.get(group)?.has(id);
  // The 3.0 composite table omits some real OBJ structures. Recover their
  // membership from explicit source groups, not name guesses or containment
  // in an entire body system (which can also contain non-bone/non-muscle tissue).
  const conventional = new Map();
  for (const line of (await readFile(dir + "conventional_part_of.txt", "utf8"))
    .trim()
    .split(/\r?\n/)
    .slice(1)) {
    const [parent, , child] = line.split("\t");
    if (!conventional.has(parent)) conventional.set(parent, new Set());
    conventional.get(parent).add(child);
  }
  function descendants(id, seen = new Set()) {
    if (seen.has(id)) return seen;
    seen.add(id);
    for (const child of conventional.get(id) ?? []) descendants(child, seen);
    return seen;
  }
  const vertebrae = descendants("FMA9914");
  const omittedMuscles = new Set([
    ...descendants("FMA9628"), // rectus abdominis
    ...descendants("FMA38506"), // extensor carpi ulnaris
  ]);
  const records = JSON.parse(
    await readFile(
      root + "assets/anatomy-raw/research/male-objects.json",
      "utf8",
    ),
  );
  return records.flatMap((r) => {
    if (!r.name) return [];
    const id = r.concept;
    if (id === "FMA7163")
      return [
        { ...r, layer: "skin", id: "BODY_SURFACE", system: "integumentary" },
      ];
    const excluded =
      /artery|arterial|vein|venous|aorta|vena cava|nerve|ganglion|lymph node|lymphatic vessel|pulmonary trunk/i.test(
        r.name,
      );
    const organ = organDefinitions.find((o) => contains(o[3], id));
    if (organ && !excluded) {
      const [key, ko, en, fma, system] = organ;
      return [
        {
          ...r,
          layer: "organs",
          id: "ORGAN_" + key,
          displayNameKo: ko,
          displayNameEn: en,
          side: key.endsWith("RIGHT")
            ? "right"
            : key.endsWith("LEFT")
              ? "left"
              : "center",
          system,
          sourceConcept: fma,
        },
      ];
    }
    const layer =
      contains("FMA72954", id) || omittedMuscles.has(id)
        ? "muscle"
        : contains("FMA23881", id) || vertebrae.has(id)
          ? "skeleton"
          : null;
    if (
      !layer ||
      /ligament|cartilage|disk|tendon|joint|capsule|meniscus/i.test(r.name)
    )
      return [];
    return [
      {
        ...r,
        ...canonical(r.name, layer),
        layer,
        system: layer === "muscle" ? "muscular" : "skeletal",
        sourceConcept: id,
      },
    ];
  });
}
export function femaleMapping(records) {
  return records.flatMap((r) => {
    const path = r.path.join("/"),
      name = r.name;
    if (name === "VH_F_skin")
      return [
        { ...r, layer: "skin", id: "BODY_SURFACE", system: "integumentary" },
      ];
    if (path.includes("VH_F_muscular_system") && !/tendon/.test(name))
      return [
        {
          ...r,
          ...canonical(name, "muscle"),
          layer: "muscle",
          system: "muscular",
        },
      ];
    if (
      path.includes("VH_F_skeletal_system") &&
      !/disk|nucleus|ligament|cartilage/.test(name)
    )
      return [
        {
          ...r,
          ...canonical(name.replace(/_(compact|spongy)_bone/, ""), "skeleton"),
          layer: "skeleton",
          system: "skeletal",
        },
      ];
    if (
      /artery|arteries|arterial|vein|venous|aorta|vena_cava|nerve|ganglion|lymph_node|vessel|pulmonary_trunk/.test(
        name,
      ) ||
      /blood_vasculature/.test(path)
    )
      return [];
    const femaleOrgans = [
      ["VH_F_cervix", "CERVIX", "자궁경부", "cervix", "center"],
      ["VH_F_uterus", "UTERUS", "자궁", "uterus", "center"],
      ["VH_F_left_ovary", "OVARY_LEFT", "왼쪽 난소", "left ovary", "left"],
      [
        "VH_F_right_ovary",
        "OVARY_RIGHT",
        "오른쪽 난소",
        "right ovary",
        "right",
      ],
      [
        "VH_F_fallopian_tube_L",
        "FALLOPIAN_TUBE_LEFT",
        "왼쪽 난관",
        "left fallopian tube",
        "left",
      ],
      [
        "VH_F_fallopian_tube_R",
        "FALLOPIAN_TUBE_RIGHT",
        "오른쪽 난관",
        "right fallopian tube",
        "right",
      ],
      ["VH_F_vagina", "VAGINA", "질", "vagina", "center"],
      [
        "VH_F_mammary_gland_L",
        "BREAST_LEFT",
        "왼쪽 유방",
        "left breast",
        "left",
      ],
      [
        "VH_F_mammary_gland_R",
        "BREAST_RIGHT",
        "오른쪽 유방",
        "right breast",
        "right",
      ],
    ];
    const femaleOrgan = femaleOrgans.find(([root]) => r.path.includes(root));
    if (femaleOrgan) {
      const [, key, ko, en, side] = femaleOrgan;
      return [
        {
          ...r,
          layer: "organs",
          id: "ORGAN_" + key,
          displayNameKo: ko,
          displayNameEn: en,
          side,
          system: key.startsWith("BREAST") ? "breast" : "reproductive",
          bodyRegions: key.startsWith("BREAST")
            ? ["BODY_CHEST"]
            : side === "center"
              ? ["BODY_PELVIS"]
              : ["BODY_PELVIS", `BODY_${side.toUpperCase()}_LOWER_ABDOMEN`],
        },
      ];
    }
    let definition;
    const roots = {
      CECUM: "VH_F_caecum",
      BRAIN: "Allen_brain",
      HEART: "VH_F_heart",
      LIVER: "VH_F_liver",
      STOMACH: "VH_F_stomach",
      PANCREAS: "VH_F_pancreas",
      SPLEEN: "VH_F_spleen",
      GALLBLADDER: "VH_F_gallbladder",
      LUNG_LEFT: "VH_F_left_lungs_L",
      LUNG_RIGHT: "VH_F_lungs_R",
      KIDNEY_LEFT: "VH_F_left_kidney",
      KIDNEY_RIGHT: "VH_F_right_kidney",
      APPENDIX: "VH_F_vermiform_appendix",
      BLADDER: "VH_F_urinary_bladder",
      BRONCHUS_LEFT: "VH_F_left_main_bronchus",
      BRONCHUS_RIGHT: "VH_F_right_main_bronchus",
    };
    for (const organ of organDefinitions) {
      const key = organ[0];
      const root = roots[key] ?? "VH_F_" + key.toLowerCase();
      if (
        r.path.some((n) => n === root || n === root + "_of_respiratory_system")
      ) {
        definition = organ;
        break;
      }
    }
    if (!definition) return [];
    const [key, ko, en, , system] = definition;
    return [
      {
        ...r,
        layer: "organs",
        id: "ORGAN_" + key,
        displayNameKo: ko,
        displayNameEn: en,
        side: key.endsWith("RIGHT")
          ? "right"
          : key.endsWith("LEFT")
            ? "left"
            : "center",
        system,
      },
    ];
  });
}
