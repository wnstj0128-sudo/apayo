import type { ConditionGuide, Question } from "@/types/clinical";
import type { BodyPartId } from "@/types/anatomy";

export const LOWER_ABDOMEN: BodyPartId[] = [
  "BODY_RIGHT_LOWER_ABDOMEN",
  "BODY_LEFT_LOWER_ABDOMEN",
  "BODY_PELVIS",
];
export const ABDOMEN: BodyPartId[] = [
  ...LOWER_ABDOMEN,
  "BODY_RIGHT_UPPER_ABDOMEN",
  "BODY_LEFT_UPPER_ABDOMEN",
];
export const HEAD: BodyPartId[] = [
  "BODY_HEAD",
  "BODY_RIGHT_TEMPLE",
  "BODY_LEFT_TEMPLE",
];
const LIMBS: BodyPartId[] = [
  "SHOULDER",
  "ARM",
  "HAND",
  "THIGH",
  "KNEE",
  "LOWER_LEG",
  "FOOT",
  "NECK",
].flatMap((part) =>
  ["RIGHT", "LEFT"].map((side) => `BODY_${side}_${part}` as BodyPartId),
);
const source = (title: string, path: string) => [
  { title: `NHS · ${title}`, url: `https://www.nhs.uk/${path}/` },
];
export const CLINICAL_REVIEW_DATE = "2026-10-12";
export const YES_NO = ["예", "아니오", "잘 모르겠어요"];
export const COMMON_QUESTIONS: Question[] = [
  {
    id: "pain",
    label: "통증 정도는 어느 정도인가요?",
    options: ["통증 없음", "1~3 · 가벼움", "4~6 · 중간", "7~10 · 심함"],
  },
  {
    id: "onset",
    label: "언제부터 시작되었나요?",
    options: ["오늘", "1~3일", "1주 이내", "1주 이상"],
  },
  { id: "vomiting", label: "구토가 있나요?", options: YES_NO },
  { id: "fever", label: "열이 있나요?", options: YES_NO },
  { id: "movement", label: "움직일 때 통증이 심해지나요?", options: YES_NO },
];
export const CONTEXT_QUESTIONS: Record<string, Question> = {
  diarrhea: { id: "diarrhea", label: "설사가 있나요?", options: YES_NO },
  urinary: {
    id: "urinary",
    label: "소변을 볼 때 아프거나 평소보다 자주 보나요?",
    options: YES_NO,
  },
  pregnancy: {
    id: "pregnancy",
    label: "현재 임신 중이거나 임신 가능성이 있나요?",
    options: [
      "임신 중",
      "가능성 있어요",
      "아니오",
      "잘 모르겠어요",
      "해당 없음",
    ],
  },
  period: {
    id: "period",
    label: "이번 통증이 생리와 관련이 있나요?",
    options: [
      "생리 전후에 아파요",
      "생리 때마다 반복돼요",
      "관련 없어요",
      "잘 모르겠어요",
      "해당 없음",
    ],
  },
  vaginalBleeding: {
    id: "vaginalBleeding",
    label: "평소 생리와 다른 질 출혈이 있나요?",
    options: YES_NO,
  },
  breastChange: {
    id: "breastChange",
    label: "유방에 새 멍울, 붉어짐 또는 피 섞인 분비물이 있나요?",
    options: YES_NO,
  },
  lightSensitivity: {
    id: "lightSensitivity",
    label: "빛이나 소리에 유난히 예민해졌나요?",
    options: YES_NO,
  },
};
export const CONDITION_GUIDES: ConditionGuide[] = [
  {
    id: "appendicitis",
    name: "충수염 등 오른쪽 하복부 통증 원인",
    description:
      "충수염은 오른쪽 아랫배 통증, 움직일 때 통증 증가, 발열·구토 등이 동반될 수 있습니다. 진찰과 검사가 필요하며 다른 복부·골반 질환과 증상이 겹칠 수 있습니다.",
    regions: ["BODY_RIGHT_LOWER_ABDOMEN"],
    anyOf: ["pain", "movement", "fever", "vomiting"],
    department: "외과·응급의학과",
    urgency: "today",
    nextStep:
      "오른쪽 아랫배 통증이 지속되거나 악화하면 오늘 진료를 받으세요. 심한 복통은 응급실에서 평가받으세요.",
    sources: source("Appendicitis", "conditions/appendicitis"),
  },
  {
    id: "gastroenteritis",
    name: "위장관 감염·장염",
    description:
      "설사와 구토를 일으키는 위장관 감염에서는 복부 불편감이 함께 나타날 수 있습니다. 증상만으로 감염 여부나 원인균을 구별할 수 없습니다.",
    regions: ABDOMEN,
    anyOf: ["diarrhea", "vomiting"],
    department: "내과·가정의학과",
    urgency: "appointment",
    nextStep:
      "마실 수 있다면 수분을 조금씩 섭취하세요. 물도 유지하지 못하거나 혈변·심한 통증이 있으면 빠르게 진료받으세요.",
    sources: source(
      "Diarrhoea and vomiting",
      "symptoms/diarrhoea-and-vomiting",
    ),
  },
  {
    id: "reflux",
    name: "위산 역류·속쓰림",
    description:
      "위산 역류는 속쓰림이나 신물이 올라오는 느낌을 일으킬 수 있습니다. 가슴 증상을 위산 역류라고 단정할 수는 없습니다.",
    regions: [...ABDOMEN, "BODY_CHEST"],
    anyOf: ["heartburn"],
    department: "내과·소화기내과",
    urgency: "appointment",
    nextStep:
      "식사와 증상의 관계를 기록하세요. 반복되거나 삼키기 어렵다면 진료가 필요합니다. 흉통·호흡곤란이 있으면 응급 안내를 우선하세요.",
    sources: source(
      "Heartburn and acid reflux",
      "conditions/heartburn-and-acid-reflux",
    ),
  },
  {
    id: "uti",
    name: "요로감염·방광염",
    description:
      "소변을 볼 때 통증, 잦은 소변, 아랫배 통증은 요로감염에서 나타날 수 있습니다. 소변검사 등으로 다른 원인과 구분해야 합니다.",
    regions: [...LOWER_ABDOMEN, "BODY_LOWER_BACK"],
    anyOf: ["urinary"],
    department: "내과·비뇨의학과",
    urgency: "today",
    nextStep:
      "배뇨 증상과 하복부 통증은 오늘 진료를 권합니다. 발열·옆구리 통증이나 임신 가능성이 있다면 반드시 함께 알려주세요.",
    sources: source(
      "Urinary tract infections",
      "conditions/urinary-tract-infections-utis",
    ),
  },
  {
    id: "period-pain",
    name: "생리통",
    description:
      "생리 전후에는 아랫배 경련이나 허리·허벅지로 퍼지는 통증이 나타날 수 있습니다. 평소와 다른 통증이나 출혈은 별도 평가가 필요합니다.",
    regions: [
      ...LOWER_ABDOMEN,
      "BODY_LOWER_BACK",
      "BODY_RIGHT_THIGH",
      "BODY_LEFT_THIGH",
    ],
    anyOf: ["period"],
    department: "산부인과",
    urgency: "appointment",
    nextStep:
      "생리 날짜와 통증을 기록하세요. 가벼운 온찜질이 도움이 될 수 있습니다. 일상에 지장이 있거나 평소보다 심하면 진료받으세요.",
    sources: source("Period pain", "symptoms/period-pain"),
  },
  {
    id: "endometriosis",
    name: "반복되는 생리통·자궁내막증 관련 정보",
    description:
      "반복되는 생리통, 골반 통증, 배뇨·배변 시 통증은 자궁내막증 등 여러 원인과 관련될 수 있습니다. 문진만으로 확진하거나 배제할 수 없습니다.",
    regions: [...LOWER_ABDOMEN, "BODY_LOWER_BACK"],
    anyOf: ["recurrentPeriod"],
    department: "산부인과",
    urgency: "appointment",
    nextStep:
      "반복 양상과 일상생활에 미치는 영향을 정리해 산부인과에서 상담하세요. 진찰·초음파 등 추가 평가가 필요할 수 있습니다.",
    sources: source("Endometriosis", "conditions/endometriosis"),
  },
  {
    id: "pelvic",
    name: "골반 통증·출혈의 원인 평가",
    description:
      "골반 통증과 평소와 다른 질 출혈은 여러 원인에서 나타납니다. 임신 관련 문제, 감염, 자궁·난소 질환 등을 의료기관에서 구분해야 합니다.",
    regions: LOWER_ABDOMEN,
    anyOf: ["vaginalBleeding"],
    department: "산부인과",
    urgency: "today",
    nextStep:
      "골반 통증과 비정상 출혈이 함께 있으면 오늘 진료받으세요. 심한 통증·어지럼·실신·많은 출혈은 즉시 응급실로 가세요.",
    sources: source("Pelvic pain", "symptoms/pelvic-pain"),
  },
  {
    id: "pregnancy-pain",
    name: "임신 가능성과 복부·골반 통증",
    description:
      "임신 중이거나 임신 가능성이 있을 때의 복부·골반 통증은 임신 위치와 상태를 확인해야 합니다. 자궁외임신 등 긴급한 원인도 증상만으로 배제할 수 없습니다.",
    regions: ABDOMEN,
    anyOf: ["pregnancy"],
    department: "산부인과·응급의학과",
    urgency: "today",
    nextStep:
      "오늘 산부인과에 연락해 평가받으세요. 갑작스러운 심한 통증, 어깨 끝 통증, 어지럼·실신이 동반되면 즉시 119 또는 응급실에 도움을 요청하세요.",
    sources: source("Ectopic pregnancy", "conditions/ectopic-pregnancy"),
  },
  {
    id: "breast-pain",
    name: "유방 통증·유방 변화",
    description:
      "유방 통증은 생리 주기와 관련되거나 다른 원인으로 생길 수 있습니다. 새 멍울, 피부 변화, 피 섞인 분비물은 진료로 확인해야 합니다.",
    regions: ["BODY_CHEST"],
    anyOf: ["breastPain", "breastChange"],
    department: "유방외과·외과",
    urgency: "appointment",
    nextStep:
      "통증 위치와 생리 주기를 기록하세요. 새 멍울·붉어짐·피 섞인 분비물이 있거나 발열이 동반되면 빠르게 진료받으세요.",
    sources: source("Breast pain", "symptoms/breast-pain"),
  },
  {
    id: "migraine",
    name: "편두통 관련 정보",
    description:
      "욱신거리는 두통과 함께 메스꺼움, 빛·소리 민감성이 나타나면 편두통과 겹치는 특징이 있습니다. 새로운 두통의 원인은 진료로 확인해야 합니다.",
    regions: HEAD,
    anyOf: ["nausea", "lightSensitivity", "throbbing"],
    department: "신경과·가정의학과",
    urgency: "appointment",
    nextStep:
      "두통의 시간·지속 기간·동반 증상을 기록하세요. 갑자기 시작된 극심한 두통이나 마비·말하기 어려움은 즉시 응급 평가를 받으세요.",
    sources: source("Migraine", "conditions/migraine"),
  },
  {
    id: "tension-headache",
    name: "긴장형 두통 관련 정보",
    description:
      "머리를 조이거나 누르는 느낌은 긴장형 두통에서 나타날 수 있습니다. 통증 양상만으로 다른 두통 원인을 배제할 수는 없습니다.",
    regions: HEAD,
    anyOf: ["pressure"],
    department: "신경과·가정의학과",
    urgency: "appointment",
    nextStep:
      "수면·스트레스와 두통의 관계를 기록하세요. 반복되거나 악화하면 진료받으세요.",
    sources: source("Tension headaches", "conditions/tension-headaches"),
  },
  {
    id: "strain",
    name: "근육·인대 손상 관련 정보",
    description:
      "운동이나 손상 뒤 움직일 때 아프고 붓는 증상은 근육·인대 손상과 겹칠 수 있습니다. 골절 등 다른 원인을 증상만으로 배제할 수 없습니다.",
    regions: [...LIMBS, "BODY_BACK", "BODY_LOWER_BACK"],
    anyOf: ["movement", "injury", "swelling"],
    department: "정형외과·재활의학과",
    urgency: "appointment",
    nextStep:
      "통증을 유발하는 활동을 줄이세요. 변형, 감각 저하, 체중을 싣지 못하는 통증, 심한 붓기가 있으면 빠르게 진료받으세요.",
    sources: source("Sprains and strains", "conditions/sprains-and-strains"),
  },
  {
    id: "back-pain",
    name: "허리 통증의 원인 평가",
    description:
      "허리 통증은 근육 등 여러 원인으로 발생할 수 있습니다. 다리 힘·감각이나 배뇨·배변 기능 변화가 있으면 긴급한 평가가 필요합니다.",
    regions: ["BODY_LOWER_BACK"],
    anyOf: ["pain", "movement"],
    department: "정형외과·재활의학과",
    urgency: "appointment",
    nextStep:
      "통증이 지속되거나 일상생활을 방해하면 진료받으세요. 회음부 감각 저하나 새로운 소변·대변 조절 문제는 즉시 응급실로 가세요.",
    sources: source("Back pain", "conditions/back-pain"),
  },
];
