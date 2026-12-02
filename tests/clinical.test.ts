import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assessSymptoms,
  canAssessSession,
  extractNarrativeFindings,
  getClinicalQuestions,
  getClinicalFindings,
  isClinicalQuestionnaireComplete,
} from "../features/disease-matching/clinical-engine";
import { anatomyById, searchAnatomy } from "../data/anatomyMeshRegistry";
import { resolveModel } from "../constants/anatomyModelRegistry";
import type { SymptomSession } from "../types/clinical";

const session = (overrides: Partial<SymptomSession> = {}): SymptomSession => ({
  regions: ["BODY_PELVIS"],
  narrative: "아랫배가 아파요",
  symptomChips: [],
  answers: {},
  redFlags: [],
  gender: "female",
  ...overrides,
});
const guideIds = (input: SymptomSession) =>
  assessSymptoms(input).matches.map((match) => match.guide.id);

test("female source anatomy includes reproductive and breast structures at every LOD, never on male", () => {
  const ids = [
    "ORGAN_UTERUS",
    "ORGAN_CERVIX",
    "ORGAN_OVARY_LEFT",
    "ORGAN_OVARY_RIGHT",
    "ORGAN_FALLOPIAN_TUBE_LEFT",
    "ORGAN_FALLOPIAN_TUBE_RIGHT",
    "ORGAN_VAGINA",
    "ORGAN_BREAST_LEFT",
    "ORGAN_BREAST_RIGHT",
  ] as const;
  for (const quality of ["low", "medium", "high"] as const)
    for (const id of ids) {
      assert.ok(
        resolveModel(
          "female",
          "organs",
          quality,
        )!.variant.structureIds!.includes(id),
      );
      assert.ok(
        !resolveModel(
          "male",
          "organs",
          quality,
        )!.variant.structureIds!.includes(id),
      );
      assert.deepEqual(anatomyById[id].gender, ["female"]);
      assert.ok(
        anatomyById[id].source.every(
          (source) => source.license === "CC-BY-4.0",
        ),
      );
      assert.ok(anatomyById[id].centers?.female?.every(Number.isFinite));
    }
  assert.equal(searchAnatomy("자궁", "organs", "female").length, 2);
  assert.equal(searchAnatomy("난소", "organs", "male").length, 0);
});
test("negative, uncertain, historical and third-party phrases are not positive evidence", () => {
  for (const text of [
    "열은 없어요",
    "구토는 안 해요",
    "발열인지 모르겠어요",
    "발열과 구토가 없습니다",
    "예전에 구토했어요",
    "어머니가 구토해요",
  ]) {
    assert.equal(
      extractNarrativeFindings(text).some((f) =>
        ["fever", "vomiting"].includes(f.id),
      ),
      false,
      text,
    );
  }
  const mixed = extractNarrativeFindings("열은 없는데 구토는 있어요");
  assert.ok(!mixed.some((f) => f.id === "fever"));
  assert.ok(mixed.some((f) => f.id === "vomiting"));
});
test("questionnaire denials and unknown answers override text while a user's correction removes a finding", () => {
  const findings = getClinicalFindings(
    session({
      narrative: "발열과 구토가 있어요. 속쓰림이 있어요.",
      answers: { fever: "아니오", vomiting: "잘 모르겠어요" },
      excludedFindings: ["heartburn"],
    }),
  );
  assert.ok(
    !findings.some((f) => ["fever", "vomiting", "heartburn"].includes(f.id)),
  );
});
test("the same selected region produces different guidance for period pain and urinary symptoms", () => {
  const period = guideIds(
    session({
      narrative: "생리 때마다 아랫배가 아파요",
      answers: { period: "생리 때마다 반복돼요", pregnancy: "아니오" },
    }),
  );
  assert.ok(period.includes("period-pain") && period.includes("endometriosis"));
  assert.ok(!period.includes("uti"));
  const urinary = guideIds(
    session({
      narrative: "소변을 볼 때 따가워요",
      answers: { urinary: "예", period: "관련 없어요", pregnancy: "아니오" },
    }),
  );
  assert.ok(urinary.includes("uti"));
  assert.ok(!urinary.includes("period-pain"));
});
test("uterus selection can start the flow and supplies pelvic context without inventing a finding", () => {
  const input = session({
    regions: [],
    structureIds: ["ORGAN_UTERUS"],
    narrative: "불편해요",
  });
  assert.ok(canAssessSession(input));
  assert.ok(getClinicalQuestions(input).some((q) => q.id === "period"));
  assert.deepEqual(guideIds(input), []);
  assert.deepEqual(getClinicalFindings(input), []);
});
test("context questions are mandatory when relevant and hidden answers cannot create unrelated findings", () => {
  const input = session({
    answers: {
      pain: "4~6 · 중간",
      onset: "오늘",
      vomiting: "아니오",
      fever: "아니오",
      movement: "아니오",
    },
  });
  assert.equal(isClinicalQuestionnaireComplete(input), false);
  for (const question of getClinicalQuestions(input))
    input.answers[question.id] ??= question.options.at(-1)!;
  assert.equal(isClinicalQuestionnaireComplete(input), true);
  const maleHead = session({
    gender: "male",
    regions: ["BODY_HEAD"],
    narrative: "머리가 아파요",
    answers: {
      pregnancy: "임신 중",
      period: "생리 때마다 반복돼요",
      vaginalBleeding: "예",
    },
  });
  assert.ok(
    !getClinicalFindings(maleHead).some((f) =>
      ["pregnancy", "period", "vaginalBleeding"].includes(f.id),
    ),
  );
});
test("pregnancy unknown does not become a positive finding but cannot reassure abdominal pain", () => {
  const result = assessSymptoms(
    session({ answers: { pregnancy: "잘 모르겠어요" } }),
  );
  assert.equal(result.urgency, "today");
  assert.ok(result.flags.some((flag) => flag.includes("임신 가능성")));
  assert.ok(!result.findings.some((f) => f.id === "pregnancy"));
});
test("severe abdominal pain with pregnancy and fainting requires emergency guidance even with an empty checklist", () => {
  const result = assessSymptoms(
    session({
      narrative: "임신 가능성이 있어요. 배가 너무 아파요. 실신했어요.",
      redFlags: [],
    }),
  );
  assert.equal(result.urgency, "emergency");
  assert.ok(result.flags.some((flag) => flag.includes("실신")));
});
test("free-text breathing and chest emergencies are recognized before region selection", () => {
  for (const text of [
    "숨이 안 쉬어져요",
    "가슴이 조이고 숨이 차요",
    "갑자기 극심한 두통이 있어요",
  ]) {
    assert.equal(
      assessSymptoms(session({ gender: "male", regions: [], narrative: text }))
        .urgency,
      "emergency",
      text,
    );
  }
});
test("explicit emergency flags persist when narrative does not mention them", () => {
  assert.equal(
    assessSymptoms(session({ narrative: "", redFlags: ["bleeding"] })).urgency,
    "emergency",
  );
});
test("back pain with new bladder control difficulty gets urgent escalation", () => {
  assert.equal(
    assessSymptoms(
      session({
        gender: "male",
        regions: ["BODY_LOWER_BACK"],
        narrative: "허리가 아프고 소변을 조절 못해요",
      }),
    ).urgency,
    "emergency",
  );
});
test("headache, reflux and limb findings use their own context rather than abdominal fixtures", () => {
  assert.ok(
    guideIds(
      session({
        gender: "male",
        regions: ["BODY_HEAD"],
        narrative: "머리가 욱신거리고 메스꺼워요",
      }),
    ).includes("migraine"),
  );
  assert.deepEqual(
    guideIds(
      session({
        gender: "male",
        regions: ["BODY_RIGHT_KNEE"],
        narrative: "운동 후 무릎이 부었어요",
      }),
    ),
    ["strain"],
  );
  assert.ok(
    guideIds(
      session({
        gender: "male",
        regions: ["BODY_LEFT_UPPER_ABDOMEN"],
        narrative: "속쓰림과 신물이 있어요",
      }),
    ).includes("reflux"),
  );
});
test("unrecognized text has an explicit no-match state and no probability or invented findings", () => {
  const result = assessSymptoms(session({ narrative: "뭔가 평소와 달라요" }));
  assert.ok(result.unrecognized);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.matches, []);
});
