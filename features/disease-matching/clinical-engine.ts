import { anatomyById } from "@/data/anatomyMeshRegistry";
import { BODY_REGIONS } from "@/data/body-regions";
import {
  ABDOMEN,
  LOWER_ABDOMEN,
  HEAD,
  COMMON_QUESTIONS,
  CONTEXT_QUESTIONS,
  CONDITION_GUIDES,
} from "@/data/clinical-guides";
import { RED_FLAGS } from "@/data/mock-clinical";
import type { BodyPartId } from "@/types/anatomy";
import type {
  ClinicalAssessment,
  ClinicalFinding,
  SymptomSession,
} from "@/types/clinical";

const FEATURE_RULES: { id: string; label: string; pattern: RegExp }[] = [
  {
    id: "pain",
    label: "통증",
    pattern: /통증|아프|아파|아픔|복통|두통|생리통/gu,
  },
  {
    id: "fever",
    label: "발열",
    pattern: /발열|고열|열(?=[이가은는\s]|$)|3[89]\s*도/gu,
  },
  { id: "vomiting", label: "구토", pattern: /구토|토했|토해|토하|토함/gu },
  { id: "diarrhea", label: "설사", pattern: /설사|묽은\s*변/gu },
  { id: "nausea", label: "메스꺼움", pattern: /메스꺼|메슥|울렁|오심/gu },
  {
    id: "movement",
    label: "움직일 때 통증 증가",
    pattern:
      /움직(?:일|이면|일때).{0,12}(?:아프|아파|통증|심해)|움직일 때 아픔/gu,
  },
  {
    id: "urinary",
    label: "배뇨 통증·빈뇨",
    pattern:
      /배뇨통|빈뇨|소변.{0,12}(?:따가|아프|아파|자주)|(?:오줌|소변).{0,5}볼\s*때.{0,6}(?:아프|아파)/gu,
  },
  {
    id: "period",
    label: "생리 관련 통증",
    pattern: /생리통|(?:생리|월경).{0,12}(?:통증|아프|아파|경련)/gu,
  },
  {
    id: "recurrentPeriod",
    label: "생리 때마다 반복되는 통증",
    pattern: /(?:생리|월경)\s*때마다.{0,12}(?:통증|아프|아파|반복)/gu,
  },
  {
    id: "vaginalBleeding",
    label: "평소와 다른 질 출혈",
    pattern:
      /부정\s*출혈|질\s*출혈|생리.{0,6}(?:아닌데|아닌|외).{0,6}(?:피|출혈)/gu,
  },
  {
    id: "pregnancy",
    label: "임신 중·임신 가능성",
    pattern: /임신\s*(?:중|가능성|했|인\s*것|한\s*것)/gu,
  },
  {
    id: "breastPain",
    label: "유방 통증",
    pattern: /(?:유방|젖가슴|유두).{0,8}(?:아프|아파|통증|쓰라)/gu,
  },
  {
    id: "breastChange",
    label: "유방 멍울·피부 또는 분비물 변화",
    pattern: /(?:유방|유두).{0,12}(?:멍울|붉|피\s*섞인|분비물)/gu,
  },
  {
    id: "heartburn",
    label: "속쓰림·신물",
    pattern: /속\s*쓰[리림려]|신물|가슴.{0,4}쓰[리림려]/gu,
  },
  { id: "throbbing", label: "욱신거림", pattern: /욱신|지끈/gu },
  {
    id: "pressure",
    label: "조이거나 누르는 통증",
    pattern: /조이|조여|압박|누르는|띠를\s*두른/gu,
  },
  {
    id: "lightSensitivity",
    label: "빛·소리 민감성",
    pattern: /(?:빛|소리).{0,8}(?:민감|예민|힘들)/gu,
  },
  {
    id: "injury",
    label: "운동·손상 이후 증상",
    pattern: /삐었|삐끗|접질|부딪|넘어졌|운동\s*(?:후|뒤)/gu,
  },
  { id: "swelling", label: "붓기", pattern: /붓|부었|부어|부종/gu },
  {
    id: "chestPain",
    label: "흉통",
    pattern: /흉통|가슴.{0,8}(?:통증|아파|아프|조여|조이|압박)/gu,
  },
  {
    id: "breathing",
    label: "호흡곤란",
    pattern: /호흡\s*곤란|숨.{0,6}(?:안\s*쉬|못\s*쉬|차|가쁘|힘들|어렵)/gu,
  },
  {
    id: "fainting",
    label: "실신·의식 변화",
    pattern: /실신|기절|의식.{0,4}(?:없|저하)|정신을\s*잃/gu,
  },
  {
    id: "weakness",
    label: "갑작스러운 마비·말하기 어려움",
    pattern:
      /(?:갑자기|한쪽).{0,12}(?:마비|힘이\s*없)|말.{0,5}(?:어눌|안\s*나|못\s*하)/gu,
  },
  {
    id: "suddenHeadache",
    label: "갑작스러운 극심한 두통",
    pattern:
      /갑자기.{0,15}(?:극심|심한|극심한|깨질|터질).{0,10}(?:두통|머리)|갑자기.{0,8}머리.{0,8}(?:깨질|터질)/gu,
  },
  {
    id: "heavyBleeding",
    label: "심한 출혈",
    pattern:
      /심한\s*출혈|피.{0,6}(?:멈추지|안\s*멈)|출혈.{0,5}(?:심해|심하|많)/gu,
  },
  {
    id: "severePain",
    label: "심한 통증",
    pattern:
      /극심한?\s*(?:통증|복통)|(?:통증|복통|아픔).{0,6}(?:심해|심하|견딜\s*수\s*없)|배.{0,6}(?:너무|심하게).{0,4}아파/gu,
  },
  {
    id: "bladderControl",
    label: "새로운 배뇨·배변 조절 문제 또는 회음부 감각 저하",
    pattern:
      /(?:소변|대변).{0,6}(?:조절|참).{0,5}(?:못|안)|회음부.{0,5}(?:감각.{0,3}(?:없|저하)|무감각)/gu,
  },
];
const NEGATIVE = /없|아니|않|안\s*(?:해|하|아|나|느)|해당\s*없|없음/u;
const UNCERTAIN = /모르|불확실|인가|인지|일까/u;

export function extractNarrativeFindings(narrative: string): ClinicalFinding[] {
  const findings = new Map<string, ClinicalFinding>();
  for (const clause of narrative.split(
    /[.!?\n,;]|하지만|그런데|그리고|지금은|현재는/u,
  )) {
    if (
      /(?:엄마|어머니|아빠|아버지|친구|가족)(?:가|이|는|의|께서)|가족력|과거력|예전에|과거에|지난해/u.test(
        clause,
      )
    )
      continue;
    const hits = FEATURE_RULES.flatMap((rule) =>
      [...clause.matchAll(rule.pattern)].map((match) => ({
        rule,
        start: match.index,
        end: match.index + match[0].length,
      })),
    ).sort((a, b) => a.start - b.start);
    for (const hit of hits) {
      const next = hits.find((other) => other.start >= hit.end);
      let tail = clause.slice(hit.end, next?.start ?? clause.length);
      if (next && /^[과와\s]*(?:및)?\s*$/u.test(tail)) {
        const afterNext = hits.find((other) => other.start >= next.end);
        tail += clause.slice(next.end, afterNext?.start ?? clause.length);
      }
      const prefix = clause.slice(Math.max(0, hit.start - 6), hit.start);
      if (
        NEGATIVE.test(tail) ||
        UNCERTAIN.test(tail) ||
        /(?:없던|아닌|없는)\s*$/u.test(prefix)
      )
        continue;
      findings.set(hit.rule.id, {
        id: hit.rule.id,
        label: hit.rule.label,
        source: "narrative",
        evidence: clause.trim().slice(0, 160),
      });
    }
  }
  return [...findings.values()];
}

export function getContextRegions(session: SymptomSession): BodyPartId[] {
  const valid = new Set(BODY_REGIONS.map((region) => region.id));
  return [
    ...new Set([
      ...session.regions,
      ...(session.structureIds ?? []).flatMap(
        (id) => anatomyById[id]?.bodyRegions ?? [],
      ),
    ]),
  ].filter((id) => valid.has(id));
}
export function canAssessSession(session: SymptomSession) {
  return (
    getContextRegions(session).length > 0 &&
    (session.narrative.trim().length > 0 || session.symptomChips.length > 0)
  );
}
export function hasReproductiveContext(session: SymptomSession) {
  return (
    session.gender === "female" ||
    (session.structureIds ?? []).some(
      (id) => anatomyById[id]?.system === "reproductive",
    ) ||
    /생리|월경|임신|자궁|난소|질\s*출혈/u.test(session.narrative)
  );
}
export function getClinicalQuestions(session: SymptomSession) {
  const regions = getContextRegions(session),
    has = (ids: BodyPartId[]) => ids.some((id) => regions.includes(id));
  const extra: string[] = [];
  if (has(ABDOMEN)) extra.push("diarrhea");
  if (has([...LOWER_ABDOMEN, "BODY_LOWER_BACK"])) extra.push("urinary");
  if (hasReproductiveContext(session)) {
    extra.push("pregnancy");
    if (has([...LOWER_ABDOMEN, "BODY_LOWER_BACK", "BODY_CHEST"]))
      extra.push("period", "vaginalBleeding");
  }
  if (has(["BODY_CHEST"])) extra.push("breastChange");
  if (has(HEAD)) extra.push("lightSensitivity");
  return [...COMMON_QUESTIONS, ...extra.map((id) => CONTEXT_QUESTIONS[id])];
}
export function isClinicalQuestionnaireComplete(session: SymptomSession) {
  return getClinicalQuestions(session).every((question) =>
    question.options.includes(session.answers[question.id]),
  );
}
export function getClinicalFindings(
  session: SymptomSession,
): ClinicalFinding[] {
  const excluded = new Set(session.excludedFindings ?? []);
  const findings = new Map(
    extractNarrativeFindings(session.narrative)
      .filter((finding) => !excluded.has(finding.id))
      .map((finding) => [finding.id, finding]),
  );
  for (const chip of session.symptomChips) {
    for (const finding of extractNarrativeFindings(chip))
      findings.set(finding.id, { ...finding, source: "chip", evidence: chip });
  }
  const active = new Set(
    getClinicalQuestions(session).map((question) => question.id),
  );
  for (const rule of FEATURE_RULES) {
    if (!active.has(rule.id)) continue;
    const answer = session.answers[rule.id];
    if (!answer) continue;
    findings.delete(rule.id);
    let positive = answer === "예";
    if (rule.id === "pain")
      positive = ["1~3 · 가벼움", "4~6 · 중간", "7~10 · 심함"].includes(answer);
    if (rule.id === "period")
      positive = ["생리 전후에 아파요", "생리 때마다 반복돼요"].includes(
        answer,
      );
    if (rule.id === "pregnancy")
      positive = ["임신 중", "가능성 있어요"].includes(answer);
    if (positive)
      findings.set(rule.id, {
        id: rule.id,
        label: rule.label,
        source: "questionnaire",
        evidence: answer,
      });
  }
  if (active.has("period") && session.answers.period) {
    findings.delete("recurrentPeriod");
    if (session.answers.period === "생리 때마다 반복돼요")
      findings.set("recurrentPeriod", {
        id: "recurrentPeriod",
        label: "생리 때마다 반복되는 통증",
        source: "questionnaire",
        evidence: session.answers.period,
      });
  }
  return [...findings.values()];
}

export function assessSymptoms(session: SymptomSession): ClinicalAssessment {
  const findings = getClinicalFindings(session),
    ids = new Set(findings.map((f) => f.id));
  const regions = getContextRegions(session),
    hasRegion = (group: BodyPartId[]) =>
      group.some((id) => regions.includes(id));
  const emergency = RED_FLAGS.filter((flag) =>
    session.redFlags.includes(flag.id),
  ).map((flag) => flag.label);
  const today: string[] = [];
  for (const id of [
    "breathing",
    "fainting",
    "weakness",
    "suddenHeadache",
    "heavyBleeding",
  ]) {
    const finding = findings.find((f) => f.id === id);
    if (finding) emergency.push(finding.label);
  }
  const severe =
    session.answers.pain === "7~10 · 심함" || ids.has("severePain");
  if (severe)
    (hasRegion([...ABDOMEN, "BODY_CHEST"]) ? emergency : today).push(
      "심한 통증 응답",
    );
  if (ids.has("chestPain")) {
    (ids.has("pressure") || ids.has("breathing") ? emergency : today).push(
      "흉통에 대한 의료 평가 필요",
    );
  }
  if (ids.has("bladderControl") && hasRegion(["BODY_LOWER_BACK", "BODY_BACK"]))
    emergency.push("허리 통증과 배뇨·배변 조절 또는 감각 변화");
  if (ids.has("breastChange")) today.push("새로운 유방 변화 확인 필요");
  const pregnancyPossible =
    ids.has("pregnancy") ||
    (hasReproductiveContext(session) &&
      session.answers.pregnancy === "잘 모르겠어요");
  if (pregnancyPossible && hasRegion(ABDOMEN))
    today.push("임신 가능성을 배제할 수 없는 복부·골반 증상");
  if (pregnancyPossible && hasRegion(HEAD))
    today.push("임신 가능성과 두통에 대한 평가 필요");
  if (hasRegion(LOWER_ABDOMEN) && ids.has("vaginalBleeding"))
    today.push("골반 증상과 평소와 다른 출혈");
  const matches = CONDITION_GUIDES.filter(
    (guide) =>
      guide.regions.some((id) => regions.includes(id)) &&
      guide.anyOf.some((id) => ids.has(id)) &&
      (!guide.allOf || guide.allOf.every((id) => ids.has(id))),
  ).map((guide) => ({
    guide,
    findings: findings.filter((f) =>
      [...guide.anyOf, ...(guide.allOf ?? [])].includes(f.id),
    ),
  }));
  return {
    findings,
    flags: [...new Set([...emergency, ...today])],
    urgency: emergency.length
      ? "emergency"
      : today.length || matches.some((match) => match.guide.urgency === "today")
        ? "today"
        : "appointment",
    matches,
    unrecognized:
      session.narrative.trim().length > 0 &&
      extractNarrativeFindings(session.narrative).length === 0,
  };
}
