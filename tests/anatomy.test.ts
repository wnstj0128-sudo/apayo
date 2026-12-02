import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ANATOMY_STRUCTURES,
  anatomyById,
  resolveAnatomyId,
  searchAnatomy,
  toggleAnatomySelection,
} from "../data/anatomyMeshRegistry";
import { BODY_REGIONS } from "../data/body-regions";
import {
  ANATOMY_MODEL_REGISTRY,
  resolveModel,
} from "../constants/anatomyModelRegistry";
import { INITIAL_LAYERS } from "../constants/models";
import {
  activateLayer,
  selectAutoQuality,
} from "../features/body-selector/anatomy-state";
import type { LayerId } from "../types/anatomy";

test("anatomy registry has unique stable IDs and only valid surface relationships", () => {
  assert.equal(
    new Set(ANATOMY_STRUCTURES.map((s) => s.id)).size,
    ANATOMY_STRUCTURES.length,
  );
  const surfaces = new Set(BODY_REGIONS.map((r) => r.id));
  const prefixes = {
    skin: "BODY_",
    muscle: "MUSCLE_",
    skeleton: "BONE_",
    organs: "ORGAN_",
  };
  for (const structure of ANATOMY_STRUCTURES) {
    assert.ok(structure.id.startsWith(prefixes[structure.layer]));
    assert.ok(
      structure.displayNameKo && structure.displayNameEn && structure.meshName,
    );
    for (const region of structure.bodyRegions)
      assert.ok(surfaces.has(region), `${structure.id}: ${region}`);
  }
  for (const id of [
    "MUSCLE_DELTOID_RIGHT",
    "MUSCLE_TRAPEZIUS_LEFT",
    "BONE_CLAVICLE_RIGHT",
    "BONE_FEMUR_LEFT",
    "ORGAN_STOMACH",
    "ORGAN_LIVER",
  ] as const)
    assert.ok(anatomyById[id]);
});
test("mesh resolution accepts explicit mappings and extras, rejects unknown or wrong-layer structures", () => {
  assert.equal(
    resolveAnatomyId("Deltoid_R", {}, "muscle", {
      Deltoid_R: "MUSCLE_DELTOID_ANTERIOR_RIGHT",
    }),
    "MUSCLE_DELTOID_ANTERIOR_RIGHT",
  );
  assert.equal(
    resolveAnatomyId("Liver", { anatomyId: "ORGAN_LIVER" }, "organs"),
    "ORGAN_LIVER",
  );
  assert.equal(
    resolveAnatomyId("Head", { bodyPartId: "BODY_HEAD" }, "skin"),
    "BODY_HEAD",
  );
  assert.equal(
    resolveAnatomyId("BONE_CLAVICLE_RIGHT", {}, "skeleton"),
    "BONE_CLAVICLE_RIGHT",
  );
  assert.equal(resolveAnatomyId("BONE_SKULL", {}, "skin"), null);
  assert.equal(resolveAnatomyId("Unregistered", {}, "muscle"), null);
  assert.equal(resolveAnatomyId("Liver", { anatomyId: 12 }, "organs"), null);
});
test("anatomical selection is additive across layers and search normalizes Korean and English", () => {
  const ids = toggleAnatomySelection(["BODY_HEAD"], "ORGAN_STOMACH");
  assert.deepEqual(ids, ["BODY_HEAD", "ORGAN_STOMACH"]);
  assert.deepEqual(toggleAnatomySelection(ids, "BODY_HEAD"), ["ORGAN_STOMACH"]);
  assert.equal(
    searchAnatomy("오른쪽삼각근앞부분", "muscle")[0].id,
    "MUSCLE_DELTOID_ANTERIOR_RIGHT",
  );
  assert.equal(searchAnatomy("left lung", "organs")[0].id, "ORGAN_LUNG_LEFT");
  assert.deepEqual(searchAnatomy("stomach", "skin"), []);
});
test("both source datasets retain searchable cervical, thoracic and lumbar vertebrae at every LOD", () => {
  for (const [prefix, count] of [
    ["C", 7],
    ["T", 12],
    ["L", 5],
  ] as const) {
    for (let number = 1; number <= count; number++) {
      const id = `BONE_${prefix}${number}` as const;
      for (const gender of ["male", "female"] as const) {
        assert.ok(
          searchAnatomy(`${prefix}${number}`, "skeleton", gender).some(
            (structure) => structure.id === id,
          ),
          `${gender}: missing searchable ${id}`,
        );
        for (const quality of ["high", "medium", "low"] as const) {
          assert.ok(
            resolveModel(
              gender,
              "skeleton",
              quality,
            )!.variant.structureIds?.includes(id),
            `${gender}/${quality}: missing ${id} mesh`,
          );
        }
      }
    }
  }
  assert.ok(
    anatomyById.BONE_L4.source.some((source) => source.concept === "FMA13075"),
  );
});

test("source muscle groups omitted from the composite table retain their real meshes", () => {
  for (const side of ["RIGHT", "LEFT"] as const) {
    for (const part of [
      "RECTUS_ABDOMINIS",
      "HUMERAL_HEAD_OF_EXTENSOR_CARPI_ULNARIS",
      "ULNAR_HEAD_OF_EXTENSOR_CARPI_ULNARIS",
    ] as const) {
      const id = `MUSCLE_${part}_${side}` as const;
      assert.ok(searchAnatomy(id, "muscle", "male").some((s) => s.id === id));
      for (const quality of ["high", "medium", "low"] as const)
        assert.ok(
          resolveModel(
            "male",
            "muscle",
            quality,
          )!.variant.structureIds?.includes(id),
        );
    }
  }
});

test("single-layer activation preserves independent opacity and existing state", () => {
  const before = structuredClone(INITIAL_LAYERS);
  for (const layer of Object.keys(before) as LayerId[]) {
    const next = activateLayer(before, layer);
    assert.deepEqual(
      Object.entries(next)
        .filter(([, v]) => v.visible)
        .map(([id]) => id),
      [layer],
    );
    for (const id of Object.keys(next) as LayerId[])
      assert.equal(next[id].opacity, before[id].opacity);
  }
  assert.deepEqual(before, INITIAL_LAYERS);
});
test("quality policy respects mobile, limited memory, data saving and desktop", () => {
  assert.equal(selectAutoQuality({ width: 390 }), "low");
  assert.equal(selectAutoQuality({ width: 1920, deviceMemory: 2 }), "low");
  assert.equal(selectAutoQuality({ width: 1920, saveData: true }), "low");
  assert.equal(selectAutoQuality({ width: 820 }), "medium");
  assert.equal(selectAutoQuality({ width: 1920, deviceMemory: 4 }), "medium");
  assert.equal(selectAutoQuality({ width: 1440 }), "high");
});
test("all layers have distinct real assets for both genders and three LODs", () => {
  for (const gender of ["male", "female"] as const)
    for (const layer of ["skin", "muscle", "skeleton", "organs"] as const) {
      assert.equal(ANATOMY_MODEL_REGISTRY[gender][layer].status, "ready");
      let previous = Infinity;
      let first: string[] | undefined;
      for (const quality of ["high", "medium", "low"] as const) {
        const model = resolveModel(gender, layer, quality)!;
        const bytes = readFileSync(
          new URL(`../public${model.variant.url}`, import.meta.url),
        );
        assert.equal(bytes.readUInt32LE(0), 0x46546c67);
        assert.equal(bytes.length, model.variant.bytes);
        const json = JSON.parse(
          bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString(),
        );
        assert.ok(json.extensionsRequired.includes("EXT_meshopt_compression"));
        assert.match(
          json.asset.copyright,
          gender === "male" ? /Share Alike 2.1 Japan/ : /CC BY 4.0/,
        );
        const nodes = json.nodes.filter(
          (n: { mesh?: number }) => n.mesh !== undefined,
        );
        const ids = [
          ...new Set<string>(
            nodes.map(
              (n: { extras: { anatomyId: string } }) => n.extras.anatomyId,
            ),
          ),
        ].sort();
        if (first) assert.deepEqual(ids, first);
        first = ids;
        if (layer === "skin")
          assert.deepEqual(ids, BODY_REGIONS.map((r) => r.id).sort());
        for (const id of ids) {
          assert.equal(
            anatomyById[id as keyof typeof anatomyById]?.selectable,
            true,
          );
          assert.ok(
            anatomyById[id as keyof typeof anatomyById]?.gender.includes(
              gender,
            ),
          );
        }
        let triangles = 0;
        for (const mesh of json.meshes)
          for (const primitive of mesh.primitives) {
            assert.ok("NORMAL" in primitive.attributes);
            triangles += json.accessors[primitive.indices].count / 3;
            assert.equal(
              json.materials[primitive.material].pbrMetallicRoughness
                .metallicFactor,
              0,
            );
          }
        assert.equal(triangles, model.variant.triangles);
        assert.ok(triangles < previous);
        previous = triangles;
        if (layer === "organs")
          for (const n of nodes)
            assert.doesNotMatch(
              n.extras.sourceName,
              /artery|arteries|vein|nerve|ganglion|aorta|vena.cava|pulmonary.trunk/i,
            );
      }
    }
});
test("partial female coverage is explicit; surface pain never selects an organ", () => {
  assert.equal(ANATOMY_MODEL_REGISTRY.female.muscle.coverage, "partial");
  assert.deepEqual(searchAnatomy("deltoid", "muscle", "female"), []);
  assert.ok(searchAnatomy("deltoid", "muscle", "male").length >= 6);
  assert.deepEqual(toggleAnatomySelection([], "BODY_RIGHT_LOWER_ABDOMEN"), [
    "BODY_RIGHT_LOWER_ABDOMEN",
  ]);
  assert.ok(anatomyById.ORGAN_APPENDIX.parentId === "ORGAN_CECUM");
});

test("source mesh aliases resolve only to selectable structures in the correct layer", () => {
  assert.equal(
    resolveAnatomyId("Clavicular part of right deltoid", {}, "muscle"),
    "MUSCLE_DELTOID_ANTERIOR_RIGHT",
  );
  assert.equal(
    resolveAnatomyId("Clavicular part of right deltoid", {}, "organs"),
    null,
  );
});

test("organ mapping retains lung tissue and female colon subdivisions", () => {
  for (const gender of ["male", "female"] as const) {
    for (const id of ["ORGAN_LUNG_LEFT", "ORGAN_LUNG_RIGHT"] as const) {
      assert.ok(
        resolveModel(gender, "organs", "low")!.variant.structureIds!.includes(
          id,
        ),
      );
      assert.ok(anatomyById[id].meshAliases.some((name) => /lung/i.test(name)));
    }
  }
  for (const id of [
    "ORGAN_CECUM",
    "ORGAN_ASCENDING_COLON",
    "ORGAN_TRANSVERSE_COLON",
    "ORGAN_DESCENDING_COLON",
    "ORGAN_SIGMOID_COLON",
  ]) {
    assert.ok(
      resolveModel("female", "organs", "low")!.variant.structureIds!.includes(
        id,
      ),
    );
  }
  assert.ok(
    resolveModel("male", "organs", "low")!.variant.structureIds!.includes(
      "ORGAN_COLON",
    ),
  );
});
