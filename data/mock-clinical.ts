import type { Disease, Question } from "@/types/clinical";
export const QUESTIONS: Question[] = [
  {
    id: "pain",
    label: "통증 정도는 어느 정도인가요?",
    options: ["1~3 · 가벼움", "4~6 · 중간", "7~10 · 심함"],
  },
  {
    id: "onset",
    label: "언제부터 시작되었나요?",
    options: ["오늘", "1~3일", "1주 이내", "1주 이상"],
  },
  { id: "vomiting", label: "구토가 있나요?", options: ["예", "아니오"] },
  {
    id: "fever",
    label: "열이 있나요?",
    options: ["예", "아니오", "잘 모르겠어요"],
  },
  {
    id: "movement",
    label: "움직일 때 통증이 심해지나요?",
    options: ["예", "아니오"],
  },
];
export const RED_FLAGS = [
  { id: "chest", label: "심한 흉통" },
  { id: "breathing", label: "심한 호흡곤란" },
  { id: "consciousness", label: "의식 저하" },
  { id: "paralysis", label: "갑작스러운 마비" },
  { id: "bleeding", label: "심한 출혈" },
  { id: "headache", label: "갑자기 발생한 극심한 두통" },
];
// Intentionally limited development fixtures. No HPO/ICD identifiers are guessed.
export const MOCK_DISEASES: Disease[] = [
  {
    id: "demo-appendicitis",
    name: "급성 충수염",
    description:
      "충수에 염증이 생기는 질환입니다. 오른쪽 하복부 통증이나 움직일 때 심해지는 통증 등이 나타날 수 있습니다. 의심되는 증상은 의료기관의 평가가 필요합니다.",
    icdCodes: [],
    symptomIds: ["abdominal-pain", "fever", "movement-pain"],
    bodyRegions: ["BODY_RIGHT_LOWER_ABDOMEN"],
    questionIds: ["movement", "fever", "vomiting"],
    redFlagIds: [],
    possibleSymptoms: ["식욕 감소", "메스꺼움", "구토"],
    sources: [
      {
        title: "NHS · Appendicitis",
        url: "https://www.nhs.uk/conditions/appendicitis/",
      },
    ],
  },
  {
    id: "demo-gastroenteritis",
    name: "장염",
    description:
      "장에 감염이나 염증이 생겨 복통, 설사, 구토 등이 나타날 수 있습니다. 증상이 지속되거나 심해지면 의료기관 상담이 권장됩니다.",
    icdCodes: [],
    symptomIds: ["abdominal-pain", "vomiting"],
    bodyRegions: [
      "BODY_RIGHT_LOWER_ABDOMEN",
      "BODY_LEFT_LOWER_ABDOMEN",
      "BODY_RIGHT_UPPER_ABDOMEN",
      "BODY_LEFT_UPPER_ABDOMEN",
    ],
    questionIds: ["vomiting", "fever"],
    redFlagIds: [],
    possibleSymptoms: ["설사", "구토", "발열"],
    sources: [
      {
        title: "NHS · Gastroenteritis",
        url: "https://www.chelwest.nhs.uk/your-visit/patient-leaflets/medicine-services/gastroenteritis",
      },
    ],
  },
  {
    id: "demo-muscle-pain",
    name: "복벽 근육통",
    description:
      "복부 근육에서 느껴지는 통증에 관한 예시 정보입니다. 움직이거나 눌렀을 때 불편함이 나타날 수 있으나, 통증의 원인은 증상만으로 구별할 수 없습니다.",
    icdCodes: [],
    symptomIds: ["movement-pain", "tenderness"],
    bodyRegions: [
      "BODY_RIGHT_LOWER_ABDOMEN",
      "BODY_LEFT_LOWER_ABDOMEN",
      "BODY_RIGHT_UPPER_ABDOMEN",
      "BODY_LEFT_UPPER_ABDOMEN",
    ],
    questionIds: ["movement"],
    redFlagIds: [],
    possibleSymptoms: ["국소 압통", "움직임에 따른 불편감"],
    sources: [
      {
        title: "NHS · Sprains and strains",
        url: "https://www.nhs.uk/conditions/sprains-and-strains/",
      },
    ],
  },
];
