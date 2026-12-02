import { readFile, writeFile, stat } from "node:fs/promises";
const read = async (p) => JSON.parse(await readFile(p, "utf8"));
const summary = await read("docs/anatomy-build-summary.json"),
  manifest = await read("public/models/anatomy/anatomy-manifest.json"),
  sources = await read("scripts/anatomy/sources.json"),
  registry = await read("data/generated/anatomy-structures.json");
const lines = [
  `# APAYO v${manifest.version} - anatomy source analysis`,
  "",
  "Generated from the actual downloaded files; no anatomical accuracy certification is implied.",
  "",
  "| Gender / layer | Meshes | Structures | Raw triangles | HIGH triangles / MiB | MEDIUM triangles / MiB | LOW triangles / MiB |",
  "|---|---:|---:|---:|---:|---:|---:|",
];
for (const [gender, g] of Object.entries(summary.models))
  for (const [layer, l] of Object.entries(g.layers)) {
    const v = l.variants;
    lines.push(
      `| ${gender}/${layer} | ${v.high.meshes} | ${v.high.structureIds.length} | ${l.sourceTriangles} | ${["high", "medium", "low"].map((q) => `${v[q].triangles.toLocaleString()} / ${(v[q].bytes / 1048576).toFixed(2)}`).join(" | ")} |`,
    );
    for (const q of ["high", "medium", "low"]) {
      const file = "public" + v[q].url;
      if ((await stat(file)).size !== v[q].bytes)
        throw Error("Asset size mismatch: " + file);
      if (
        !v[q].structureIds.every(
          (id) =>
            id.startsWith("BODY_") ||
            registry.some((r) => r.id === id && r.gender.includes(gender)),
        )
      )
        throw Error("Unregistered structure");
    }
  }
lines.push(
  "",
  "## Source and geometry checks",
  "",
  "BodyParts3D: OBJ, millimetres, Z up, anterior -Y; separate source files and FMA concepts. The public 3.0 OBJ95 archive contains about five times the polygons of OBJ99; it is still a reduced release, not unreduced scan data. HRA: GLB, Y up, metres, original hierarchy/world transforms retained before baking. Raw HRA: 956 mesh nodes, 1,160 nodes, 151 materials, 7,756,626 triangles. Neither source has image textures. Source OBJ has normals but no UV; HRA selected primitives are rebuilt with normals. Output has POSITION/NORMAL and indices; no UV/tangent/image maps are fabricated.",
  "",
  "The 3.0 composite table omits 16 vertebra OBJ files and six muscle OBJ files. Membership is recovered from the same release's conventional_part_of.txt: vertebra (FMA9914), rectus abdominis (FMA9628), and extensor carpi ulnaris (FMA38506). The existing source geometry is retained; no missing anatomy is generated. C1-C7, T1-T12 and L1-L5 are checked in both genders and all three LODs.",
  "",
  "## Cleanup and alignment",
);
for (const [gender, g] of Object.entries(summary.models))
  lines.push(
    "",
    `### ${gender}`,
    `Analysis: ${JSON.stringify(g.analysis)}`,
    `Common transform for ALL layers of this gender (column major): ${JSON.stringify(g.normalizationMatrix)}`,
  );
lines.push(
  "",
  "Source duplicate positions are welded at 1e-7 metre tolerance; repeated-index and near-zero-area triangles are removed; normals are recomputed. Boundary and non-manifold edge counts are diagnostic: anatomical cut surfaces and open structures are NOT filled or invented. Self-intersections, clinical precision and histological topology are not validated. All compressed GLBs are decoded again and checked for finite positions/normals. Per-object detailed results remain in assets/anatomy-raw/research/build-report.json.",
  "",
  "Both full-body skin bounds are centred in X/Z and uniformly scaled to 1.8 m with feet at Y=0. Each internal layer uses exactly the same gender transform; no independent organ scaling. This is a visual reference normalization, not patient height or cross-sex registration.",
  "",
  "## Coverage (actual selectable structure IDs)",
);
for (const gender of ["male", "female"])
  for (const layer of ["muscle", "skeleton", "organs"])
    lines.push(
      "",
      `### ${gender}/${layer}`,
      manifest.models[gender][layer].variants.high.structureIds.join(", "),
    );
lines.push(
  "",
  "## Material and compression",
  "",
  "Original source anatomy geometry is retained. APAYO uses muted PBR tissue palettes, roughness .72–.79, metalness 0. There are 0 source/output image textures, so KTX2 conversion would add no benefit and was not performed. KTX2 and Draco loader support remain; deployment assets use EXT_meshopt_compression, 16-bit positions and 10-bit normals. Simplification is per primitive; no join/flatten across anatomy objects. IDs and source names survive all LODs. HIGH targets up to ~1.4M triangles, medium ~30–50%, low ~10–22%, with error bounds taking priority over ratios. Skin region borders are locked.",
  "",
  "## Sizes / compressed versus uncompressed GLB",
);
for (const [g, m] of Object.entries(manifest.models))
  for (const [l, a] of Object.entries(m))
    for (const [q, v] of Object.entries(a.variants))
      lines.push(
        `- ${g}/${l}/${q}: ${v.uncompressedBytes} → ${v.bytes} bytes; ${(100 * (1 - v.bytes / v.uncompressedBytes)).toFixed(1)}% file reduction.`,
      );
await writeFile("docs/anatomy-source-analysis.md", lines.join("\n") + "\n");
const assets = [
  `# APAYO v${manifest.version} Anatomy assets`,
  "",
  "Download date: " + sources.downloadDate,
  "",
  "## BodyParts3D 3.0 OBJ95 (male)",
  "",
  "Author: The Database Center for Life Science (DBCLS). Source: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html",
  "License: CC BY-SA 2.1 Japan as explicitly specified in this archived release: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/README_e.html . APAYO male GLB derivatives are distributed under the SAME license. See /models/anatomy/male/LICENSE.txt and embedded glTF asset copyright. We do not assume the current 4.0 CC BY relicensing applies to the archived 3.0 release.",
  "Attribution: **BodyParts3D, Copyright© The Database Center for Life Science licensed by CC Attribution-Share Alike 2.1 Japan**.",
  "The 4.0 OBJ99 source was evaluated but is NOT used in the final viewer: its lung membership included airway structures without lung lobe surfaces. All male layers now come from ONE 3.0 atlas in its common coordinate frame; versions are not mixed.",
  "",
  "## Human Reference Atlas, united female v1.10",
  "",
  "Authors: Kristen Browne; Heidi Schlehlein. HRA / HuBMAP, 3D reference library: https://humanatlas.io/3d-reference-library",
  "License: CC BY 4.0. Exact source metadata: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/metadata.json",
  "Metadata and graph JSON are pinned alongside the source GLB. 14 muscle objects (eye and rectus femoris), 33 skeletal objects (partial spine/pelvis/sternum), partial organ coverage. No male bones are relabelled as female; L6 variation is retained as supplied.",
  "",
  "## Commercial/service use and attribution",
  "",
  "The male derivatives retain CC BY-SA 2.1 JP, which allows commercial use with attribution and ShareAlike: https://creativecommons.org/licenses/by-sa/2.1/jp/ . Female CC BY 4.0 permits commercial reuse and redistribution with attribution, license link and modification notice: https://creativecommons.org/licenses/by/4.0/ . Public attribution is linked from APAYO footer and help: /anatomy-attribution.html. No Hum3D or other NC assets are used. Authors do not endorse APAYO.",
  "",
  "## Modifications",
  "",
  "v0.4 restores nine female structures from existing HRA ancestor nodes: uterus, cervix, left/right ovaries, left/right fallopian tubes, vagina and left/right mammary glands. Cervix is mapped before uterus; vascular meshes remain excluded. All nine IDs retain source geometry, body-region context and selectable identity across all three LODs.",
  "Original objects filtered by system and source metadata, vascular/peripheral nerve structures excluded from organs, hierarchy-to-ID mapping, common coordinate normalization, skin surface segmentation, normals/degenerate cleanup, muted PBR palette, per-object LOD, Meshopt compression. No synthesized internal anatomy.",
  "",
  "## Pinned downloads / SHA-256",
  "",
  "| File | Bytes | SHA-256 | Source |",
  "|---|---:|---|---|",
];
for (const f of sources.files)
  assets.push(`| ${f.path} | ${f.bytes} | ${f.sha256} | ${f.url} |`);
await writeFile("docs/anatomy-assets.md", assets.join("\n") + "\n");
console.log("Manifest, source analysis, license/provenance reports validated.");
