import type { AnatomyId, BodyPartId, Gender } from "./anatomy";
export type MatchLevel = "매우 높음" | "높음" | "보통" | "낮음";
export interface StructuredSymptom {
  id: string;
  label: string;
  hpoTerms: string[];
  regions: BodyPartId[];
  source: "user" | "questionnaire";
}
export interface Question {
  id: string;
  label: string;
  options: string[];
  relatedRegions?: BodyPartId[];
}
export interface Disease {
  id: string;
  name: string;
  description: string;
  icdCodes: string[];
  orphanetId?: string;
  symptomIds: string[];
  bodyRegions: BodyPartId[];
  questionIds: string[];
  redFlagIds: string[];
  possibleSymptoms: string[];
  sources: { title: string; url: string }[];
}
export interface DiseaseMatch {
  disease: Disease;
  level: MatchLevel;
  matchingFeatures: string[];
  isMock: true;
}
export interface SymptomSession {
  gender?: Gender;
  structureIds?: AnatomyId[];
  excludedFindings?: string[];
  regions: BodyPartId[];
  narrative: string;
  symptomChips: string[];
  answers: Record<string, string>;
  redFlags: string[];
}
export type CareUrgency = "emergency" | "today" | "appointment";
export interface ClinicalFinding {
  id: string;
  label: string;
  source: "narrative" | "questionnaire" | "chip";
  evidence: string;
}
export interface ConditionGuide {
  id: string;
  name: string;
  description: string;
  regions: BodyPartId[];
  anyOf: string[];
  allOf?: string[];
  department: string;
  urgency: CareUrgency;
  nextStep: string;
  sources: { title: string; url: string }[];
}
export interface ClinicalAssessment {
  findings: ClinicalFinding[];
  flags: string[];
  urgency: CareUrgency;
  matches: { guide: ConditionGuide; findings: ClinicalFinding[] }[];
  unrecognized: boolean;
}
/** Future service boundaries: the LLM structures language; only a data-backed engine ranks candidates. */
export interface ClinicalPipeline {
  structure(narrative: string): Promise<StructuredSymptom[]>;
  assessRedFlags(symptoms: StructuredSymptom[]): Promise<string[]>;
  match(
    symptoms: StructuredSymptom[],
    regions: BodyPartId[],
  ): Promise<DiseaseMatch[]>;
  explain(matches: DiseaseMatch[]): Promise<string>;
}
