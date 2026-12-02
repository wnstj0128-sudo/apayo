import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BODY_REGIONS,
  bodyRegionById,
  searchRegions,
  toggleRegion,
} from "../data/body-regions";
import {
  assessMockRedFlags,
  canContinueSession,
  getMockMatches,
  isQuestionnaireComplete,
} from "../features/disease-matching/mock-engine";
import type { SymptomSession } from "../types/clinical";
const session = (overrides: Partial<SymptomSession> = {}): SymptomSession => ({
  regions: [],
  narrative: "",
  symptomChips: [],
  answers: {},
  redFlags: [],
  ...overrides,
});
test("each gender GLB exposes exactly the region registry with finite, renderable geometry", () => {
  const registered = BODY_REGIONS.map((r) => r.id).sort();
  assert.equal(new Set(registered).size, registered.length);
  for (const gender of ["male", "female"]) {
    const bytes = readFileSync(
      new URL(`../public/models/${gender}-skin.glb`, import.meta.url),
    );
    assert.equal(bytes.readUInt32LE(0), 0x46546c67);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const json = JSON.parse(
      bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString(),
    );
    assert.deepEqual(
      json.nodes.map((n: { name: string }) => n.name).sort(),
      registered,
    );
    json.accessors.forEach(
      (a: { count: number; min?: number[]; max?: number[] }) => {
        assert.ok(a.count > 0);
        assert.ok(a.min?.every(Number.isFinite) ?? true);
        assert.ok(a.max?.every(Number.isFinite) ?? true);
      },
    );
    json.nodes.forEach((n: { name: string; extras: { bodyPartId: string } }) =>
      assert.equal(n.name, n.extras.bodyPartId),
    );
  }
});
test("multi selection is additive and toggles only the clicked region", () => {
  let ids = toggleRegion([], "BODY_HEAD");
  ids = toggleRegion(ids, "BODY_RIGHT_NECK");
  assert.deepEqual(ids, ["BODY_HEAD", "BODY_RIGHT_NECK"]);
  assert.deepEqual(toggleRegion(ids, "BODY_HEAD"), ["BODY_RIGHT_NECK"]);
});
test("search handles spacing and stable anatomical connections", () => {
  assert.ok(
    searchRegions("오른쪽하복부").some(
      (r) => r.id === "BODY_RIGHT_LOWER_ABDOMEN",
    ),
  );
  assert.ok(searchRegions("두통").some((r) => r.id === "BODY_HEAD"));
  assert.ok(
    bodyRegionById.BODY_RIGHT_UPPER_ABDOMEN.relatedAnatomy.includes(
      "ORGAN_GALLBLADDER",
    ),
  );
});
test("continue requires a body region and meaningful symptom data", () => {
  assert.equal(canContinueSession(session({ narrative: "통증" })), false);
  assert.equal(
    canContinueSession(session({ regions: ["BODY_HEAD"], narrative: "  " })),
    false,
  );
  assert.equal(
    canContinueSession(
      session({ regions: ["BODY_HEAD"], symptomChips: ["저림"] }),
    ),
    true,
  );
});
test("questionnaire requires valid answers to all questions", () => {
  assert.equal(isQuestionnaireComplete({ pain: "7~10 · 심함" }), false);
  assert.equal(
    isQuestionnaireComplete({
      pain: "4~6 · 중간",
      onset: "오늘",
      vomiting: "아니오",
      fever: "잘 모르겠어요",
      movement: "예",
    }),
    true,
  );
});
test("negative and unknown responses never become matched positive findings", () => {
  const matches = getMockMatches(
    session({
      regions: ["BODY_RIGHT_LOWER_ABDOMEN"],
      answers: {
        fever: "잘 모르겠어요",
        vomiting: "아니오",
        movement: "아니오",
      },
    }),
  );
  assert.equal(matches.length, 3);
  assert.ok(
    matches.every(
      (m) =>
        !m.matchingFeatures.includes("발열") &&
        !m.matchingFeatures.includes("구토") &&
        !m.matchingFeatures.includes("움직일 때 통증 증가"),
    ),
  );
});
test("specified abdominal fixture displays high similarity and only reported findings", () => {
  const matches = getMockMatches(
    session({
      regions: ["BODY_RIGHT_LOWER_ABDOMEN"],
      answers: { fever: "예", movement: "예", vomiting: "아니오" },
    }),
  );
  assert.equal(matches[0].level, "높음");
  assert.deepEqual(matches[0].matchingFeatures, [
    "오른쪽 하복부 통증",
    "움직일 때 통증 증가",
    "발열",
  ]);
});
test("unsupported regions produce no unrelated abdominal matches", () => {
  assert.deepEqual(
    getMockMatches(
      session({ regions: ["BODY_RIGHT_SHOULDER"], narrative: "어깨가 아파요" }),
    ),
    [],
  );
});
test("severe pain warning survives an empty red-flag checklist", () => {
  assert.deepEqual(
    assessMockRedFlags(session({ answers: { pain: "7~10 · 심함" } })),
    ["심한 통증 응답"],
  );
  assert.deepEqual(assessMockRedFlags(session({ redFlags: ["breathing"] })), [
    "심한 호흡곤란",
  ]);
});
