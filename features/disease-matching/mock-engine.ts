import { MOCK_DISEASES, QUESTIONS, RED_FLAGS } from "@/data/mock-clinical";
import type { SymptomSession, DiseaseMatch } from "@/types/clinical";
export function canContinueSession(session: SymptomSession) {
  return (
    session.regions.length > 0 &&
    (session.narrative.trim().length > 0 || session.symptomChips.length > 0)
  );
}
export function isQuestionnaireComplete(answers: SymptomSession["answers"]) {
  return QUESTIONS.every((q) => q.options.includes(answers[q.id]));
}
export function assessMockRedFlags(session: SymptomSession) {
  const flags = RED_FLAGS.filter((flag) =>
    session.redFlags.includes(flag.id),
  ).map((flag) => flag.label);
  if (session.answers.pain === "7~10 · 심함") flags.push("심한 통증 응답");
  return flags;
}
/** Fixture selection, not a validated diagnostic/matching engine. Free text is never treated as structured evidence. */
export function getMockMatches(session: SymptomSession): DiseaseMatch[] {
  return MOCK_DISEASES.filter((d) =>
    d.bodyRegions.some((id) => session.regions.includes(id)),
  ).map((disease) => {
    const matchingFeatures: string[] = [];
    if (disease.id === "demo-appendicitis")
      matchingFeatures.push("오른쪽 하복부 통증");
    else matchingFeatures.push("복부 불편감");
    if (
      disease.questionIds.includes("movement") &&
      (session.answers.movement === "예" ||
        session.symptomChips.includes("움직일 때 아픔"))
    )
      matchingFeatures.push("움직일 때 통증 증가");
    if (disease.questionIds.includes("fever") && session.answers.fever === "예")
      matchingFeatures.push("발열");
    if (
      disease.questionIds.includes("vomiting") &&
      session.answers.vomiting === "예"
    )
      matchingFeatures.push("구토");
    return {
      disease,
      level:
        disease.id === "demo-appendicitis" && matchingFeatures.length >= 3
          ? "높음"
          : disease.id === "demo-muscle-pain"
            ? "낮음"
            : "보통",
      matchingFeatures,
      isMock: true,
    };
  });
}
