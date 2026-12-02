/** v0.2 derivative assets. Original v0.1 GLBs remain untouched as source fixtures.
 * Skin texture variation is procedural rendering detail, not patient imagery or anatomical data.
 */
import { mkdir, readFile, writeFile, copyFile, stat } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, simplify, draco, prune } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";
import sharp from "sharp";
import { Color } from "three";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const out = new URL("public/models/anatomy/", root);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });
await MeshoptSimplifier.ready;
for (const layer of ["skin", "muscle", "skeleton", "organs"]) {
  for (const gender of ["male", "female"])
    await mkdir(new URL(`${layer}/${gender}/`, out), { recursive: true });
}
await mkdir(new URL("skin/textures/", out), { recursive: true });

// Tileable, low-amplitude microrelief. Repeats contain no anatomical shapes.
const size = 256,
  normal = Buffer.alloc(size * size * 3),
  rough = Buffer.alloc(size * size * 3);
const height = (u, v) =>
  0.45 * Math.sin(2 * Math.PI * (17 * u + 13 * v)) +
  0.28 * Math.sin(2 * Math.PI * (31 * u - 19 * v)) +
  0.18 * Math.cos(2 * Math.PI * (47 * u + 41 * v));
for (let y = 0; y < size; y++)
  for (let x = 0; x < size; x++) {
    const index = (y * size + x) * 3,
      u = x / size,
      v = y / size;
    const dx = (height(u + 1 / size, v) - height(u - 1 / size, v)) * 0.25,
      dy = (height(u, v + 1 / size) - height(u, v - 1 / size)) * 0.25;
    const length = Math.hypot(dx, dy, 1);
    normal[index] = Math.round(((-0.5 * dx) / length + 0.5) * 255);
    normal[index + 1] = Math.round(((-0.5 * dy) / length + 0.5) * 255);
    normal[index + 2] = Math.round((0.5 / length + 0.5) * 255);
    const value = Math.round(216 + height(u, v) * 16);
    rough[index] = rough[index + 1] = rough[index + 2] = value;
  }
await sharp(normal, { raw: { width: size, height: size, channels: 3 } })
  .png()
  .toFile(fileURLToPath(new URL("skin/textures/skin-normal.png", out)));
await sharp(rough, { raw: { width: size, height: size, channels: 3 } })
  .png()
  .toFile(fileURLToPath(new URL("skin/textures/skin-roughness.png", out)));
const baseTone = new Color("#c99e88"),
  warmTone = new Color("#c38e80");
const gaussian = (v, mean, width) => Math.exp(-(((v - mean) / width) ** 2));
const metrics = {
  version: "0.2.0",
  compression: "KHR_draco_mesh_compression",
  models: {},
  textures: {
    normal: "skin-normal.png",
    roughness: "skin-roughness.png",
    size: 256,
  },
  notes:
    "Procedural skin shading, not scanned skin. Surface regions remain approximate.",
};
for (const gender of ["male", "female"]) {
  metrics.models[gender] = {};
  for (const [quality, ratio] of [
    ["high", 1],
    ["medium", 0.55],
    ["low", 0.24],
  ]) {
    const source = new URL(`public/models/${gender}-skin.glb`, root);
    const doc = await io.read(fileURLToPath(source));
    const buffer = doc.getRoot().listBuffers()[0];
    const normalTexture = doc
      .createTexture("Skin micro normal")
      .setImage(await readFile(new URL("skin/textures/skin-normal.png", out)))
      .setMimeType("image/png");
    const roughnessTexture = doc
      .createTexture("Skin roughness")
      .setImage(
        await readFile(new URL("skin/textures/skin-roughness.png", out)),
      )
      .setMimeType("image/png");
    for (const mesh of doc.getRoot().listMeshes())
      for (const primitive of mesh.listPrimitives()) {
        const positions = primitive.getAttribute("POSITION"),
          count = positions.getCount();
        const colors = new Float32Array(count * 3),
          uv = new Float32Array(count * 2),
          point = [];
        for (let i = 0; i < count; i++) {
          positions.getElement(i, point);
          const [x, y, z] = point;
          const warmth =
            0.17 * gaussian(y, 1.68, 0.045) +
            0.12 * gaussian(y, 0.5, 0.06) +
            0.08 * gaussian(Math.abs(x), 0.42, 0.09);
          const tone = baseTone.clone().lerp(warmTone, warmth);
          const variation =
            1 + 0.012 * Math.sin(x * 27 + y * 9) * Math.cos(z * 19 - y * 6);
          colors.set(
            [tone.r * variation, tone.g * variation, tone.b * variation],
            i * 3,
          );
          // Planar projection is sufficient for seamless fine repeating maps; base color uses 3D coordinates.
          uv.set([(x + z * 0.37) * 14, y * 14], i * 2);
        }
        primitive.setAttribute(
          "COLOR_0",
          doc
            .createAccessor()
            .setType("VEC3")
            .setArray(colors)
            .setBuffer(buffer),
        );
        primitive.setAttribute(
          "TEXCOORD_0",
          doc.createAccessor().setType("VEC2").setArray(uv).setBuffer(buffer),
        );
        primitive
          .getMaterial()
          .setName("APAYO matte skin")
          .setBaseColorFactor([1, 1, 1, 1])
          .setMetallicFactor(0)
          .setRoughnessFactor(0.86)
          .setNormalTexture(normalTexture)
          .setNormalScale(0.22)
          .setMetallicRoughnessTexture(roughnessTexture);
      }
    doc
      .getRoot()
      .listNodes()
      .forEach((node) =>
        node.setExtras({
          ...node.getExtras(),
          anatomyId: node.getName(),
          assetRevision: "0.2",
        }),
      );
    await doc.transform(weld());
    if (ratio < 1)
      await doc.transform(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio,
          error: 0.001,
          lockBorder: true,
        }),
      );
    await doc.transform(
      prune(),
      draco({
        method: "edgebreaker",
        quantizePosition: 16,
        quantizeNormal: 12,
        quantizeColor: 10,
        quantizeTexcoord: 12,
      }),
    );
    const file = new URL(`skin/${gender}/${quality}.glb`, out);
    await io.write(fileURLToPath(file), doc);
    const triangles = doc
      .getRoot()
      .listMeshes()
      .reduce(
        (sum, mesh) =>
          sum +
          mesh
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
    const bytes = (await stat(file)).size;
    metrics.models[gender][quality] = {
      url: `/models/anatomy/skin/${gender}/${quality}.glb`,
      triangles,
      bytes,
    };
    console.log(
      `${gender}/${quality}: ${triangles} triangles, ${(bytes / 1024).toFixed(0)} KB`,
    );
  }
}
// Local decoders avoid external CDN requests and work offline after asset delivery.
for (const [kind, files] of Object.entries({
  draco: ["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"],
  basis: ["basis_transcoder.js", "basis_transcoder.wasm"],
})) {
  const target = new URL(`public/decoders/${kind}/`, root);
  await mkdir(target, { recursive: true });
  const source = new URL(
    `node_modules/three/examples/jsm/libs/${kind === "draco" ? "draco/gltf" : "basis"}/`,
    root,
  );
  for (const file of files)
    await copyFile(new URL(file, source), new URL(file, target));
  await copyFile(
    new URL(`node_modules/three/examples/jsm/libs/${kind}/README.md`, root),
    new URL("README.md", target),
  );
}
await copyFile(
  new URL("node_modules/draco3dgltf/README.md", root),
  new URL("public/decoders/draco/UPSTREAM.md", root),
);
await writeFile(
  new URL("build-metrics.json", out),
  JSON.stringify(metrics, null, 2) + "\n",
);
const original = JSON.parse(
  await readFile(new URL("public/models/provenance.json", root), "utf8"),
);
await writeFile(
  new URL("provenance.json", out),
  JSON.stringify(
    {
      ...original,
      derivative: {
        generator: "scripts/prepare-anatomy.mjs",
        version: "0.2.0",
        textures: "Original procedural roughness and normal detail; not scans.",
      },
    },
    null,
    2,
  ) + "\n",
);
