import type { ModelBounds } from "@/types/anatomy";

export function frameModel(bounds: ModelBounds, aspect: number, fov = 34) {
  const center = bounds.min.map(
    (value, axis) => (value + bounds.max[axis]) / 2,
  ) as [number, number, number];
  const size = bounds.min.map((value, axis) =>
    Math.max(0.01, bounds.max[axis] - value),
  );
  const tangent = Math.tan((fov * Math.PI) / 360);
  const distance = Math.max(
    0.3,
    (Math.max(size[1], size[0] / Math.max(0.1, aspect)) / (2 * tangent)) * 1.3 +
      size[2] / 2,
  );
  return {
    center,
    distance,
    minDistance: Math.max(0.15, distance * 0.25),
    maxDistance: Math.max(5.4, distance * 2),
  };
}
