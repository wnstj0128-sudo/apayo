import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { Document, NodeIO, Logger } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  weld,
  simplify,
  meshopt,
  cloneDocument,
  prune,
} from "@gltf-transform/functions";
import {
  MeshoptEncoder,
  MeshoptDecoder,
  MeshoptSimplifier,
} from "meshoptimizer";
import { Matrix4, Color } from "three";
import { maleMapping, femaleMapping } from "./mapping.mjs";
import {
  parseObj,
  transformGeometry,
  normalizeMatrix,
  cleanAndAnalyze,
  splitSurface,
  surfaceRegion,
} from "./geometry.mjs";
const root = fileURLToPath(new URL("../../", import.meta.url));
const raw = root + "assets/anatomy-raw/";
await Promise.all([
  MeshoptEncoder.ready,
  MeshoptDecoder.ready,
  MeshoptSimplifier.ready,
]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
    "meshopt.decoder": MeshoptDecoder,
  });
const log = new Logger(Logger.Verbosity.WARN);
const manifest = {
  version: "0.4.0",
  compression: "EXT_meshopt_compression",
  models: {},
  sources: [
    {
      gender: "male",
      dataset: "BodyParts3D 3.0 OBJ95",
      author: "The Database Center for Life Science",
      license: "CC-BY-SA-2.1-JP",
      url: "https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/",
    },
    {
      gender: "female",
      dataset: "Human Reference Atlas female v1.10",
      author: "Kristen Browne; Heidi Schlehlein",
      license: "CC-BY-4.0",
      url: "https://humanatlas.io/3d-reference-library",
    },
  ],
};
const structureBounds = new Map();
const registry = new Map(),
  reports = {};
const palette = {
  skin: "#d9b89e",
  muscle: "#9c4c48",
  skeleton: "#dbcfb3",
  organs: "#b88170",
  brain: "#c5a79a",
  heart: "#9d494b",
  lung: "#c78b91",
  liver: "#86554a",
  kidney: "#935950",
  gallbladder: "#7e9076",
  stomach: "#d2a18c",
  intestine: "#c99884",
};
function materialColor(r) {
  if (r.layer !== "organs") return palette[r.layer];
  for (const key of [
    "brain",
    "heart",
    "lung",
    "liver",
    "kidney",
    "gallbladder",
    "stomach",
  ])
    if (r.id.toLowerCase().includes(key)) return palette[key];
  return palette.intestine;
}
function makeDoc() {
  const d = new Document().setLogger(log);
  d.createBuffer();
  d.createScene("APAYO anatomy");
  return d;
}
function addGeometry(doc, r, p, n, indices) {
  const buffer = doc.getRoot().listBuffers()[0],
    scene = doc.getRoot().listScenes()[0];
  const color = materialColor(r),
    matName = r.layer + color;
  let mat = doc
    .getRoot()
    .listMaterials()
    .find((m) => m.getName() === matName);
  if (!mat) {
    const c = new Color(color);
    mat = doc
      .createMaterial(matName)
      .setBaseColorFactor([c.r, c.g, c.b, 1])
      .setRoughnessFactor(r.layer === "skin" ? 0.72 : 0.79)
      .setMetallicFactor(0);
  }
  const primitive = doc
    .createPrimitive()
    .setAttribute(
      "POSITION",
      doc.createAccessor().setType("VEC3").setArray(p).setBuffer(buffer),
    )
    .setAttribute(
      "NORMAL",
      doc.createAccessor().setType("VEC3").setArray(n).setBuffer(buffer),
    )
    .setMaterial(mat);
  if (indices)
    primitive.setIndices(
      doc
        .createAccessor()
        .setType("SCALAR")
        .setArray(new Uint32Array(indices))
        .setBuffer(buffer),
    );
  const sourceName = r.name ?? r.id,
    mesh = doc.createMesh(sourceName).addPrimitive(primitive);
  scene.addChild(
    doc
      .createNode(sourceName)
      .setMesh(mesh)
      .setExtras({
        anatomyId: r.id,
        sourceName,
        sourceFile: r.file ?? "3d-vh-f-united.glb",
        sourceConcept: r.sourceConcept ?? null,
        layer: r.layer,
        system: r.system,
      }),
  );
}
function register(r, gender, b) {
  if (r.layer === "skin") return;
  const key = gender + ":" + r.id;
  const previous = structureBounds.get(key);
  const merged = previous
    ? {
        min: b.min.map((v, i) => Math.min(v, previous.min[i])),
        max: b.max.map((v, i) => Math.max(v, previous.max[i])),
      }
    : b;
  structureBounds.set(key, merged);
  const old = registry.get(r.id),
    center = merged.min.map((n, i) => (n + merged.max[i]) / 2);
  const zone =
    center[1] > 1.43
      ? "head-neck"
      : center[1] < 0.9
        ? "lower-limb"
        : Math.abs(center[0]) > 0.22
          ? "upper-limb"
          : "torso";
  const prefix =
    r.layer === "muscle" ? "MUSCLE" : r.layer === "skeleton" ? "BONE" : "ORGAN";
  let parentId =
    prefix +
    "_GROUP_" +
    (r.layer === "organs" ? r.system : zone).toUpperCase().replaceAll("-", "_");
  if (/^BONE_L\d+$/.test(r.id)) parentId = "BONE_LUMBAR_SPINE";
  if (/^BONE_C\d+$/.test(r.id)) parentId = "BONE_CERVICAL_SPINE";
  if (/^BONE_T\d+$/.test(r.id)) parentId = "BONE_THORACIC_SPINE";
  if (r.id === "ORGAN_APPENDIX") parentId = "ORGAN_CECUM";
  const source = {
    dataset: gender === "male" ? "BodyParts3D 3.0 OBJ95" : "HRA female v1.10",
    author:
      gender === "male"
        ? "The Database Center for Life Science"
        : "Kristen Browne; Heidi Schlehlein",
    license: gender === "male" ? "CC-BY-SA-2.1-JP" : "CC-BY-4.0",
    concept: r.sourceConcept ?? null,
    file: r.file ?? r.name,
  };
  registry.set(r.id, {
    id: r.id,
    meshName: old?.meshName ?? r.name,
    meshAliases: [
      ...new Set([...(old?.meshAliases ?? []), r.name, r.file].filter(Boolean)),
    ],
    displayNameKo: r.displayNameKo,
    displayNameEn: r.displayNameEn,
    layer: r.layer,
    system: r.system,
    parentId,
    side: r.side,
    bodyRegions: r.bodyRegions ??
      old?.bodyRegions ?? [surfaceRegion(center, center[2])],
    gender: [...new Set([...(old?.gender ?? []), gender])],
    selectable: true,
    defaultVisible: true,
    source: [...(old?.source ?? []), source],
    centers: { ...(old?.centers ?? {}), [gender]: center },
  });
}
for (const gender of ["male", "female"]) {
  console.log("Preparing", gender);
  const rows =
    gender === "male"
      ? await maleMapping(root)
      : femaleMapping(
          JSON.parse(
            await readFile(raw + "research/female-objects.json", "utf8"),
          ),
        );
  const female =
    gender === "female" ? await io.read(raw + "hra-female/source.glb") : null;
  function fromFemale(r) {
    const node = female
      .getRoot()
      .listNodes()
      .find((n) => n.getName() === r.name);
    if (!node?.getMesh()) throw new Error("Missing source node " + r.name);
    const primitives = node.getMesh().listPrimitives();
    if (primitives.length !== 1)
      throw new Error("Multi primitive requires explicit adapter " + r.name);
    const p = primitives[0],
      positions = p.getAttribute("POSITION").getArray(),
      indices =
        p.getIndices()?.getArray() ??
        Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
    return transformGeometry(
      { positions, indices },
      new Matrix4().fromArray(node.getWorldMatrix()),
    );
  }
  const skinRow = rows.find((r) => r.layer === "skin");
  const skinSource =
    gender === "male"
      ? parseObj(await readFile(root + skinRow.path, "utf8"))
      : fromFemale(skinRow);
  const matrix = normalizeMatrix(skinSource, gender);
  const docs = Object.fromEntries(
    ["skin", "muscle", "skeleton", "organs"].map((l) => [l, makeDoc()]),
  );
  const report = {
    sourceMeshCount: rows.length,
    normalizationMatrix: matrix.toArray(),
    objects: [],
    layers: {},
  };
  for (const r of rows) {
    const source =
      gender === "male"
        ? parseObj(await readFile(root + r.path, "utf8"))
        : fromFemale(r);
    const transformed = transformGeometry(source, matrix);
    const { geometry, analysis } = cleanAndAnalyze(transformed);
    report.objects.push({
      name: r.name,
      id: r.id,
      layer: r.layer,
      ...analysis,
      uv: false,
      tangent: false,
    });
    register(r, gender, analysis.bounds);
    if (r.layer === "skin")
      for (const region of splitSurface(geometry))
        addGeometry(
          docs.skin,
          { ...r, ...region, name: region.id },
          region.positions,
          region.normals,
        );
    else
      addGeometry(
        docs[r.layer],
        r,
        geometry.getAttribute("position").array,
        geometry.getAttribute("normal").array,
        geometry.index.array,
      );
    geometry.dispose();
  }
  manifest.models[gender] = {};
  for (const [layer, base] of Object.entries(docs)) {
    const dir = `${root}public/models/anatomy/${gender}/${layer}/`;
    base.getRoot().getAsset().copyright =
      gender === "male"
        ? "BodyParts3D, Copyright© The Database Center for Life Science licensed by CC Attribution-Share Alike 2.1 Japan; APAYO modifications under the same license."
        : "Human Reference Atlas; Kristen Browne; Heidi Schlehlein; CC BY 4.0; modified by APAYO";
    await mkdir(dir, { recursive: true });
    const layerRows = report.objects.filter((r) => r.layer === layer);
    const sourceTriangles = layerRows.reduce((n, r) => n + r.triangles, 0);
    const variants = {};
    for (const [quality, ratio, error] of [
      ["high", Math.min(0.85, 1400000 / sourceTriangles), 0.002],
      [
        "medium",
        layer === "muscle"
          ? 0.3
          : gender === "female" && layer === "organs"
            ? 0.3
            : 0.5,
        0.008,
      ],
      [
        "low",
        layer === "muscle"
          ? 0.15
          : gender === "female" && layer === "organs"
            ? 0.1
            : 0.22,
        0.02,
      ],
    ]) {
      const doc = cloneDocument(base);
      doc.setLogger(log);
      await doc.transform(
        weld(),
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: Math.min(
            ratio,
            (quality === "high"
              ? 1400000
              : quality === "medium"
                ? 550000
                : 220000) / sourceTriangles,
          ),
          error,
          lockBorder: layer === "skin",
        }),
        prune(),
      );
      const triangles = doc
        .getRoot()
        .listMeshes()
        .reduce(
          (sum, m) =>
            sum +
            m
              .listPrimitives()
              .reduce(
                (s, p) =>
                  s +
                  (p.getIndices()?.getCount() ??
                    p.getAttribute("POSITION").getCount()) /
                    3,
                0,
              ),
          0,
        );
      const uncompressedBytes = (await io.writeBinary(doc)).byteLength;
      // Do not join meshes: source object selection identity survives every LOD.
      await doc.transform(
        meshopt({
          encoder: MeshoptEncoder,
          level: "high",
          quantizePosition: 16,
          quantizeNormal: 10,
        }),
      );
      const binary = await io.writeBinary(doc),
        hash = createHash("sha256").update(binary).digest("hex");
      const file = `${quality}.${hash.slice(0, 12)}.glb`;
      await writeFile(dir + file, binary);
      const nodes = doc
        .getRoot()
        .listNodes()
        .filter((n) => n.getMesh());
      const ids = [
        ...new Set(nodes.map((n) => n.getExtras().anatomyId)),
      ].sort();
      variants[quality] = {
        url: `/models/anatomy/${gender}/${layer}/${file}`,
        bytes: binary.byteLength,
        uncompressedBytes,
        triangles,
        meshes: nodes.length,
        structureIds: ids,
        sha256: hash,
      };
      // Round trip decoder validates compressed mesh payload, names, normals, finite positions.
      const check = await io.readBinary(binary);
      for (const mesh of check.getRoot().listMeshes())
        for (const p of mesh.listPrimitives())
          if (
            !p.getAttribute("NORMAL") ||
            !p.getAttribute("POSITION").getArray().every(Number.isFinite)
          )
            throw new Error("Invalid output " + file);
      console.log(
        `${gender}/${layer}/${quality}: ${nodes.length} meshes, ${triangles} triangles, ${(binary.byteLength / 1048576).toFixed(2)} MiB`,
      );
    }
    report.layers[layer] = { sourceTriangles, variants };
    manifest.models[gender][layer] = {
      status: "ready",
      gender,
      layer,
      label: { skin: "피부", muscle: "근육", skeleton: "골격", organs: "장기" }[
        layer
      ],
      material: "source",
      provenance:
        gender === "male"
          ? "BodyParts3D 3.0 · DBCLS · CC BY-SA 2.1 Japan"
          : "Human Reference Atlas · Browne & Schlehlein · CC BY 4.0",
      coverage:
        gender === "female" && layer !== "skin" ? "partial" : "reference",
      coverageNote:
        gender === "female" && layer === "muscle"
          ? "여성 원본에는 안구 주변 근육과 대퇴직근만 포함되어 있습니다."
          : gender === "female" && layer === "skeleton"
            ? "여성 원본의 척추·골반 일부·흉골입니다. 두개골·갈비뼈·팔·다리뼈는 포함되지 않습니다."
            : gender === "female" && layer === "organs"
              ? "자궁·자궁경부·난소·난관·질·유방을 포함한 여성 장기입니다. 위 등 원본에 없는 구조는 표시하지 않습니다."
              : undefined,
      variants,
    };
  }
  reports[gender] = report;
}
await mkdir(root + "data/generated/", { recursive: true });
await writeFile(
  root + "data/generated/anatomy-structures.json",
  JSON.stringify([...registry.values()], null, 2) + "\n",
);
await writeFile(
  root + "public/models/anatomy/anatomy-manifest.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
await writeFile(
  root + "assets/anatomy-raw/research/build-report.json",
  JSON.stringify(reports, null, 2) + "\n",
);
await writeFile(
  root + "docs/anatomy-build-summary.json",
  JSON.stringify(
    {
      version: manifest.version,
      structures: registry.size,
      models: Object.fromEntries(
        Object.entries(reports).map(([gender, r]) => [
          gender,
          {
            normalizationMatrix: r.normalizationMatrix,
            layers: r.layers,
            analysis: {
              sourceMeshCount: r.sourceMeshCount,
              vertices: r.objects.reduce((s, o) => s + o.vertices, 0),
              triangles: r.objects.reduce((s, o) => s + o.triangles, 0),
              duplicateVertices: r.objects.reduce(
                (s, o) => s + o.duplicateVertices,
                0,
              ),
              degenerateTriangles: r.objects.reduce(
                (s, o) => s + o.degenerateTriangles,
                0,
              ),
              boundaryEdges: r.objects.reduce((s, o) => s + o.boundaryEdges, 0),
              nonManifoldEdges: r.objects.reduce(
                (s, o) => s + o.nonManifoldEdges,
                0,
              ),
            },
          },
        ]),
      ),
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "Anatomy production assets validated; registered structures:",
  registry.size,
);
