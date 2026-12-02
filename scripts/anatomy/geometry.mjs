import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Vector3,
} from "three";
export function parseObj(text) {
  const p = [],
    indices = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("v "))
      p.push(...line.trim().split(/\s+/).slice(1, 4).map(Number));
    if (line.startsWith("f ")) {
      const ids = line
        .trim()
        .split(/\s+/)
        .slice(1)
        .map((v) => Number(v.split("/")[0]) - 1);
      for (let i = 1; i < ids.length - 1; i++)
        indices.push(ids[0], ids[i], ids[i + 1]);
    }
  }
  return { positions: new Float32Array(p), indices: new Uint32Array(indices) };
}
export function transformGeometry(input, matrix) {
  const positions = new Float32Array(input.positions.length),
    v = new Vector3();
  for (let i = 0; i < positions.length; i += 3) {
    v.fromArray(input.positions, i).applyMatrix4(matrix);
    v.toArray(positions, i);
  }
  return { positions, indices: input.indices };
}
export function bounds(input) {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < input.positions.length; i++) {
    const a = i % 3;
    min[a] = Math.min(min[a], input.positions[i]);
    max[a] = Math.max(max[a], input.positions[i]);
  }
  return { min, max };
}
export function normalizeMatrix(skin, gender) {
  // BP3D: mm, Z-up, anterior -Y. HRA glTF: world metres, Y-up, anterior +Z.
  const axes =
    gender === "male"
      ? new Matrix4().set(
          0.001,
          0,
          0,
          0,
          0,
          0,
          0.001,
          0,
          0,
          -0.001,
          0,
          0,
          0,
          0,
          0,
          1,
        )
      : new Matrix4();
  const b = bounds(transformGeometry(skin, axes)),
    scale = 1.8 / (b.max[1] - b.min[1]);
  const offset = new Matrix4().makeTranslation(
    -(b.min[0] + b.max[0]) / 2,
    -b.min[1],
    -(b.min[2] + b.max[2]) / 2,
  );
  return new Matrix4()
    .makeScale(scale, scale, scale)
    .multiply(offset)
    .multiply(axes);
}
export function cleanAndAnalyze(input) {
  const unique = new Map(),
    points = [],
    remap = new Uint32Array(input.positions.length / 3);
  for (let i = 0; i < remap.length; i++) {
    const p = Array.from(input.positions.subarray(i * 3, i * 3 + 3));
    if (!p.every(Number.isFinite)) throw new Error("Non-finite geometry");
    const key = p.map((n) => Math.round(n * 1e7)).join(",");
    if (!unique.has(key)) {
      unique.set(key, points.length / 3);
      points.push(...p);
    }
    remap[i] = unique.get(key);
  }
  const edges = new Map(),
    indices = [];
  let degenerate = 0;
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3();
  for (let i = 0; i < input.indices.length; i += 3) {
    const ids = [
      remap[input.indices[i]],
      remap[input.indices[i + 1]],
      remap[input.indices[i + 2]],
    ];
    a.fromArray(points, ids[0] * 3);
    b.fromArray(points, ids[1] * 3);
    c.fromArray(points, ids[2] * 3);
    if (new Set(ids).size < 3 || b.sub(a).cross(c.sub(a)).lengthSq() < 1e-22) {
      degenerate++;
      continue;
    }
    indices.push(...ids);
    for (let j = 0; j < 3; j++) {
      const x = ids[j],
        y = ids[(j + 1) % 3],
        key = x < y ? `${x}:${y}` : `${y}:${x}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  const geometry = new BufferGeometry().setAttribute(
    "position",
    new Float32BufferAttribute(points, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return {
    geometry,
    analysis: {
      vertices: input.positions.length / 3,
      triangles: input.indices.length / 3,
      duplicateVertices: remap.length - unique.size,
      degenerateTriangles: degenerate,
      boundaryEdges: [...edges.values()].filter((n) => n === 1).length,
      nonManifoldEdges: [...edges.values()].filter((n) => n > 2).length,
      bounds: bounds(input),
    },
  };
}
// v0.1 IDs remain stable. These are approximate surface regions, not organ inference.
export function surfaceRegion([x, y], normalZ) {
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
  if (normalZ < 0 && y > 1.16) return "BODY_BACK";
  if (normalZ < 0 && y > 0.9) return "BODY_LOWER_BACK";
  if (y > 1.19) return "BODY_CHEST";
  if (y > 1.065) return `BODY_${side}_UPPER_ABDOMEN`;
  if (y > 0.9) return `BODY_${side}_LOWER_ABDOMEN`;
  return "BODY_PELVIS";
}
export function splitSurface(geometry) {
  const p = geometry.getAttribute("position"),
    n = geometry.getAttribute("normal"),
    idx = geometry.index.array,
    groups = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const tri = [idx[i], idx[i + 1], idx[i + 2]],
      center = [0, 1, 2].map(
        (a) => tri.reduce((sum, j) => sum + p.array[j * 3 + a], 0) / 3,
      ),
      nz = tri.reduce((s, j) => s + n.getZ(j), 0) / 3,
      id = surfaceRegion(center, nz);
    if (!groups.has(id)) groups.set(id, { p: [], n: [] });
    const g = groups.get(id);
    for (const j of tri) {
      g.p.push(p.getX(j), p.getY(j), p.getZ(j));
      g.n.push(n.getX(j), n.getY(j), n.getZ(j));
    }
  }
  return [...groups].map(([id, g]) => ({
    id,
    positions: new Float32Array(g.p),
    normals: new Float32Array(g.n),
  }));
}
