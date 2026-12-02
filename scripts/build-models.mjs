/** Build self-contained region-addressable GLBs from CC0 MakeHuman graphical assets.
 * No MakeHuman application source is included. Run: npm run models:build.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { BufferGeometry, Float32BufferAttribute } from "three";
const dir = new URL("../public/models/", import.meta.url);
const upstream =
  "https://raw.githubusercontent.com/makehumancommunity/makehuman/master/";
await mkdir(new URL("source/", dir), { recursive: true });
const provenance = [];
async function asset(path) {
  const file = new URL("source/" + path.split("/").at(-1), dir);
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch {
    const response = await fetch(upstream + path);
    if (!response.ok)
      throw new Error(`Asset download failed: ${response.status} ${path}`);
    text = await response.text();
    await writeFile(file, text);
  }
  provenance.push({
    source: upstream + path,
    sha256: createHash("sha256").update(text).digest("hex"),
  });
  return text;
}
await asset("LICENSE.ASSETS.md");
const obj = await asset("makehuman/data/3dobjs/base.obj");
const base = [],
  faces = [];
let group = "";
for (const line of obj.split("\n")) {
  const [tag, ...values] = line.trim().split(/\s+/);
  if (tag === "v") base.push(values.map(Number));
  if (tag === "g") group = values[0];
  if (tag === "f" && group === "body")
    faces.push(values.map((v) => Number(v.split("/")[0]) - 1));
}
// One Catmull–Clark pass; shared normals are computed BEFORE region splitting.
function subdivide(points, polygons) {
  const out = points.map((p) => [...p]);
  const edges = new Map(),
    adjacent = points.map(() => []),
    edgeLists = points.map(() => []);
  const mean = (ps) =>
    [0, 1, 2].map((a) => ps.reduce((s, p) => s + p[a], 0) / ps.length);
  const centers = polygons.map((face) => mean(face.map((i) => points[i])));
  polygons.forEach((face, fi) =>
    face.forEach((a, j) => {
      adjacent[a].push(fi);
      const b = face[(j + 1) % face.length],
        key = [a, b].sort((x, y) => x - y).join(":");
      if (!edges.has(key)) {
        edges.set(key, { a, b, faces: [] });
        edgeLists[a].push(key);
        edgeLists[b].push(key);
      }
      edges.get(key).faces.push(fi);
    }),
  );
  points.forEach((p, i) => {
    if (!adjacent[i].length) return;
    const n = adjacent[i].length,
      f = mean(adjacent[i].map((fi) => centers[fi]));
    const r = mean(
      edgeLists[i].map((k) => {
        const e = edges.get(k);
        return mean([points[e.a], points[e.b]]);
      }),
    );
    out[i] = p.map((v, a) => (f[a] + 2 * r[a] + (n - 3) * v) / n);
  });
  for (const e of edges.values()) {
    e.index = out.length;
    out.push(
      mean([points[e.a], points[e.b], ...e.faces.map((i) => centers[i])]),
    );
  }
  const centerStart = out.length;
  out.push(...centers);
  const quads = [];
  polygons.forEach((face, fi) =>
    face.forEach((a, j) => {
      const next = face[(j + 1) % face.length],
        prev = face[(j + face.length - 1) % face.length];
      quads.push([
        a,
        edges.get([a, next].sort((x, y) => x - y).join(":")).index,
        centerStart + fi,
        edges.get([prev, a].sort((x, y) => x - y).join(":")).index,
      ]);
    }),
  );
  return { points: out, polygons: quads };
}
function region([x, y], normalZ) {
  const side = x > 0 ? "LEFT" : "RIGHT",
    ax = Math.abs(x);
  if (y > 1.565)
    return ax > 0.066 && y < 1.7 && y > 1.64
      ? `BODY_${side}_TEMPLE`
      : "BODY_HEAD";
  if (y > 1.435 && ax < 0.105) return `BODY_${side}_NECK`;
  if (ax > 0.185 && y > 1.345) return `BODY_${side}_SHOULDER`;
  if (ax > 0.225 && y > 1.045) return `BODY_${side}_ARM`;
  if (ax > 0.25 && y > 0.75) return `BODY_${side}_HAND`;
  if (y < 0.13) return `BODY_${side}_FOOT`;
  if (y < 0.445) return `BODY_${side}_LOWER_LEG`;
  if (y < 0.555) return `BODY_${side}_KNEE`;
  if (y < 0.86) return `BODY_${side}_THIGH`;
  // Surface orientation is stable across male/female depth differences.
  if (normalZ < 0 && y > 1.16) return "BODY_BACK";
  if (normalZ < 0 && y > 0.9) return "BODY_LOWER_BACK";
  if (y > 1.19) return "BODY_CHEST";
  if (y > 1.065) return `BODY_${side}_UPPER_ABDOMEN`;
  if (y > 0.9) return `BODY_${side}_LOWER_ABDOMEN`;
  return "BODY_PELVIS";
}
for (const gender of ["male", "female"]) {
  let points = base.map((p) => [...p]);
  for (const name of [
    `asian-${gender}-young`,
    `universal-${gender}-young-averagemuscle-averageweight`,
  ]) {
    const target = await asset(
      `makehuman/data/targets/macrodetails/${name}.target`,
    );
    for (const line of target.split("\n")) {
      if (!/^\d/.test(line)) continue;
      const [i, x, y, z] = line.trim().split(/\s+/).map(Number);
      points[i][0] += x;
      points[i][1] += y;
      points[i][2] += z;
    }
  }
  const used = [...new Set(faces.flat())],
    minY = Math.min(...used.map((i) => points[i][1])),
    maxY = Math.max(...used.map((i) => points[i][1]));
  const scale = 1.8 / (maxY - minY);
  points = points.map(([x, y, z]) => [
    x * scale,
    (y - minY) * scale,
    z * scale,
  ]);
  const sub = subdivide(points, faces);
  points = sub.points;
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(points.flat(), 3),
  );
  const triangles = [];
  for (const [a, b, c, d] of sub.polygons) triangles.push(a, b, c, a, c, d);
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute("normal");
  const regions = new Map();
  for (let i = 0; i < triangles.length; i += 3) {
    const indices = triangles.slice(i, i + 3),
      center = [0, 1, 2].map(
        (a) => indices.reduce((s, id) => s + points[id][a], 0) / 3,
      );
    const normalZ = indices.reduce((sum, vi) => sum + normals.getZ(vi), 0) / 3;
    const id = region(center, normalZ);
    if (!regions.has(id)) regions.set(id, { p: [], n: [] });
    for (const vi of indices) {
      regions.get(id).p.push(...points[vi]);
      regions
        .get(id)
        .n.push(normals.getX(vi), normals.getY(vi), normals.getZ(vi));
    }
  }
  const gltf = {
    asset: { version: "2.0", generator: "APAYO CC0 region pipeline" },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [
      {
        name: "Clinical porcelain",
        pbrMetallicRoughness: {
          baseColorFactor: [0.65, 0.7, 0.74, 1],
          metallicFactor: 0.06,
          roughnessFactor: 0.58,
        },
      },
    ],
    buffers: [],
    bufferViews: [],
    accessors: [],
  };
  const buffers = [];
  let offset = 0;
  function accessor(values, bounds) {
    const array = new Float32Array(values),
      bytes = Buffer.from(array.buffer),
      index = gltf.accessors.length;
    gltf.bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: bytes.length,
      target: 34962,
    });
    offset += bytes.length;
    buffers.push(bytes);
    const acc = {
      bufferView: gltf.bufferViews.length - 1,
      componentType: 5126,
      count: values.length / 3,
      type: "VEC3",
    };
    if (bounds) {
      acc.min = [Infinity, Infinity, Infinity];
      acc.max = [-Infinity, -Infinity, -Infinity];
      values.forEach((v, i) => {
        acc.min[i % 3] = Math.min(acc.min[i % 3], v);
        acc.max[i % 3] = Math.max(acc.max[i % 3], v);
      });
    }
    gltf.accessors.push(acc);
    return index;
  }
  for (const [id, { p, n }] of regions) {
    const node = gltf.nodes.length;
    gltf.scenes[0].nodes.push(node);
    gltf.nodes.push({
      name: id,
      mesh: node,
      extras: { bodyPartId: id, layer: "skin" },
    });
    gltf.meshes.push({
      name: id,
      primitives: [
        {
          attributes: {
            POSITION: accessor(p, true),
            NORMAL: accessor(n, false),
          },
          material: 0,
        },
      ],
    });
  }
  const bin = Buffer.concat(buffers);
  gltf.buffers.push({ byteLength: bin.length });
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  const jc = Buffer.alloc(8);
  jc.writeUInt32LE(json.length, 0);
  jc.writeUInt32LE(0x4e4f534a, 4);
  const bc = Buffer.alloc(8);
  bc.writeUInt32LE(bin.length, 0);
  bc.writeUInt32LE(0x004e4942, 4);
  await writeFile(
    new URL(`${gender}-skin.glb`, dir),
    Buffer.concat([header, jc, json, bc, bin]),
  );
  console.log(
    `${gender}: ${regions.size} regions, ${triangles.length / 3} triangles, ${(bin.length / 1024 / 1024).toFixed(1)} MB`,
  );
  geometry.dispose();
}
await writeFile(
  new URL("provenance.json", dir),
  JSON.stringify({ license: "CC0-1.0", assets: provenance }, null, 2),
);
