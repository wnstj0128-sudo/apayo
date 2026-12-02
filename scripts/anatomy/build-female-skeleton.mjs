import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { Document, NodeIO, Logger } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, simplify, meshopt, cloneDocument, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { Box3, Matrix4, Color } from "three";
import { cleanAndAnalyze, transformGeometry } from "./geometry.mjs";
import { bonehubMapping } from "./bonehub-mapping.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const readJSON = async (path) => JSON.parse(await readFile(root + path, "utf8"));
const saveJSON = async (path, value) => writeFile(root + path, JSON.stringify(value, null, 2) + "\n");
const config = await readJSON("scripts/anatomy/bonehub-source.json");
const source = {
  dataset: "BoneHub Visible Human Female full skeleton",
  author: "Seyed Hamidreza Alavi; Malte Asseln; aligned CT: Andreassen et al. (2023)",
  license: "CC-BY-4.0",
  url: "https://huggingface.co/datasets/BoneHub/visible-human-3d-models",
  revision: config.revision,
};
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder,
});
const logger = new Logger(Logger.Verbosity.WARN);
const loader = new STLLoader(), entries = [], totalBounds = new Box3();
const axes = new Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
for (const file of config.files) {
  const bytes = await readFile(root + "assets/anatomy-raw/bonehub-female/" + file.path.split("/").at(-1));
  if (createHash("sha256").update(bytes).digest("hex") !== file.sha256) throw new Error("Source checksum mismatch: " + file.path);
  const geometry = loader.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  geometry.applyMatrix4(axes);
  geometry.computeBoundingBox();
  totalBounds.union(geometry.boundingBox);
  entries.push({ row: bonehubMapping(file), geometry });
}
if (entries.length !== 143 || new Set(entries.map(({ row }) => row.id)).size !== 143) throw new Error("Female skeleton must have 143 unique source structures");
const scale = 1.8 / (totalBounds.max.y - totalBounds.min.y);
const normalization = new Matrix4().makeScale(scale, scale, scale).multiply(new Matrix4().makeTranslation(
  -(totalBounds.min.x + totalBounds.max.x) / 2, -totalBounds.min.y, -(totalBounds.min.z + totalBounds.max.z) / 2,
));
const base = new Document().setLogger(logger), buffer = base.createBuffer(), scene = base.createScene("Visible Human Female skeleton");
const color = new Color("#dbcfb3");
const material = base.createMaterial("bone").setBaseColorFactor([color.r, color.g, color.b, 1]).setRoughnessFactor(0.79).setMetallicFactor(0);
base.getRoot().getAsset().copyright = "BoneHub: Seyed Hamidreza Alavi and Malte Asseln (2026), doi:10.57967/HF/10464; aligned Visible Human CT: Andreassen et al. (2023), doi:10.1038/s41597-022-01905-2; CC BY 4.0; modified by APAYO";
const currentRegistry = await readJSON("data/generated/anatomy-structures.json");
const registry = new Map();
for (const original of currentRegistry) {
  const entry = structuredClone(original);
  if (entry.layer === "skeleton" && entry.gender.includes("female")) {
    entry.gender = entry.gender.filter((g) => g !== "female");
    entry.source = entry.source.filter((s) => !/HRA female|BoneHub/.test(s.dataset));
    delete entry.centers?.female;
    if (!entry.gender.length) continue;
  }
  registry.set(entry.id, entry);
}
const objects = [];
for (const { row, geometry: raw } of entries) {
  const positions = raw.getAttribute("position").array;
  const input = transformGeometry({ positions, indices: Uint32Array.from({ length: positions.length / 3 }, (_, i) => i) }, normalization);
  const { geometry, analysis } = cleanAndAnalyze(input);
  raw.dispose();
  const accessor = (name, type, array) => base.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
  const primitive = base.createPrimitive()
    .setAttribute("POSITION", accessor(row.id + " positions", "VEC3", geometry.getAttribute("position").array))
    .setAttribute("NORMAL", accessor(row.id + " normals", "VEC3", geometry.getAttribute("normal").array))
    .setIndices(accessor(row.id + " indices", "SCALAR", new Uint32Array(geometry.index.array)))
    .setMaterial(material);
  scene.addChild(base.createNode(row.name).setMesh(base.createMesh(row.name).addPrimitive(primitive)).setExtras({
    anatomyId: row.id, sourceName: row.name, sourceFile: row.file,
    sourceDataset: source.dataset, sourceRevision: source.revision, layer: "skeleton", system: "skeletal",
  }));
  const previous = registry.get(row.id);
  registry.set(row.id, {
    id: row.id, meshName: previous?.meshName ?? row.name,
    meshAliases: [...new Set([...(previous?.meshAliases ?? []), row.name])],
    displayNameKo: row.displayNameKo, displayNameEn: previous?.displayNameEn ?? row.displayNameEn,
    layer: "skeleton", system: "skeletal", parentId: row.parentId, side: row.side,
    bodyRegions: row.bodyRegions, gender: [...(previous?.gender ?? []), "female"],
    selectable: true, defaultVisible: true,
    source: [...(previous?.source ?? []), { ...source, file: row.file }],
    centers: { ...(previous?.centers ?? {}), female: analysis.bounds.min.map((n, i) => (n + analysis.bounds.max[i]) / 2) },
  });
  objects.push({ name: row.name, id: row.id, layer: "skeleton", ...analysis, uv: false, tangent: false });
  geometry.dispose();
}
const sourceTriangles = objects.reduce((sum, object) => sum + object.triangles, 0);
const variants = {}, directory = root + "public/models/anatomy/female/skeleton/";
await mkdir(directory, { recursive: true });
for (const [quality, target, error] of [["high", 1000000, 0.002], ["medium", 400000, 0.008], ["low", 160000, 0.02]]) {
  const doc = cloneDocument(base).setLogger(logger);
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: target / sourceTriangles, error }), prune());
  const triangles = doc.getRoot().listMeshes().reduce((sum, mesh) => sum + mesh.listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0), 0);
  const uncompressedBytes = (await io.writeBinary(doc)).byteLength;
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 16, quantizeNormal: 10 }));
  const binary = await io.writeBinary(doc), sha256 = createHash("sha256").update(binary).digest("hex");
  const filename = `${quality}.${sha256.slice(0, 12)}.glb`;
  const check = await io.readBinary(binary);
  const nodes = check.getRoot().listNodes().filter((node) => node.getMesh());
  const structureIds = nodes.map((node) => node.getExtras().anatomyId).sort();
  if (structureIds.length !== 143 || new Set(structureIds).size !== 143) throw new Error("LOD dropped source identity");
  for (const node of nodes) for (const primitive of node.getMesh().listPrimitives()) {
    if (!primitive.getAttribute("NORMAL") || !primitive.getAttribute("POSITION").getArray().every(Number.isFinite)) throw new Error("Invalid compressed bone: " + node.getName());
  }
  await writeFile(directory + filename, binary);
  variants[quality] = { url: `/models/anatomy/female/skeleton/${filename}`, bytes: binary.byteLength, uncompressedBytes, triangles, meshes: nodes.length, structureIds, sha256 };
  console.log(`female/skeleton/${quality}: ${nodes.length} structures, ${triangles} triangles, ${(binary.byteLength / 1048576).toFixed(2)} MiB`);
}
const manifest = await readJSON("public/models/anatomy/anatomy-manifest.json");
manifest.version = "0.5.0";
manifest.sources = [...manifest.sources.filter((s) => !s.dataset.startsWith("BoneHub")), { gender: "female", layer: "skeleton", ...source }];
manifest.models.female.skeleton = {
  status: "ready", gender: "female", layer: "skeleton", label: "골격", material: "source",
  provenance: "BoneHub · Visible Human Female · Alavi & Asseln / Andreassen et al. · CC BY 4.0",
  coverage: "reference",
  coverageNote: "여성 전신 골격 143개 구조 · 두개골부터 손·발까지 선택할 수 있습니다. 원본 CT의 팔꿈치 일부는 불완전하며, 손·발가락뼈는 손가락·발가락별 묶음입니다.",
  variants,
};
const report = await readJSON("assets/anatomy-raw/research/build-report.json");
report.female.objects = [...report.female.objects.filter((o) => o.layer !== "skeleton"), ...objects];
report.female.sourceMeshCount = report.female.objects.length;
report.female.layers.skeleton = { sourceTriangles, variants };
report.female.skeletonSource = source;
report.female.skeletonNormalizationMatrix = normalization.clone().multiply(axes).toArray();
const summary = await readJSON("docs/anatomy-build-summary.json");
summary.version = manifest.version;
summary.structures = registry.size;
summary.models.female.layers.skeleton = report.female.layers.skeleton;
summary.models.female.skeletonSource = source;
summary.models.female.skeletonNormalizationMatrix = report.female.skeletonNormalizationMatrix;
summary.models.female.analysis = { sourceMeshCount: report.female.sourceMeshCount };
for (const key of ["vertices", "triangles", "duplicateVertices", "degenerateTriangles", "boundaryEdges", "nonManifoldEdges"]) summary.models.female.analysis[key] = report.female.objects.reduce((sum, object) => sum + object[key], 0);
await saveJSON("data/generated/anatomy-structures.json", [...registry.values()]);
await saveJSON("public/models/anatomy/anatomy-manifest.json", manifest);
await saveJSON("assets/anatomy-raw/research/build-report.json", report);
await saveJSON("docs/anatomy-build-summary.json", summary);
await writeFile(directory + "LICENSE.txt", `${base.getRoot().getAsset().copyright}\nhttps://creativecommons.org/licenses/by/4.0/\n${source.url}\nRevision: ${source.revision}\nOriginal aligned CT: https://doi.org/10.1038/s41597-022-01905-2\nAPAYO modifications: coordinate rotation, translation, uniform visual scale to 1.8 units, normal reconstruction, mesh cleanup, material, per-bone simplification, Meshopt compression and selectable structure IDs. Original pose retained; no invented bone geometry.\nSee /anatomy-attribution.html and docs/female-full-skeleton.md for source limitations.\n`);
