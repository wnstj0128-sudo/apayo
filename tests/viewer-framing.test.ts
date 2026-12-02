import { test } from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { frameModel } from "../features/body-selector/viewer-framing";
import type { ModelBounds } from "../types/anatomy";

test("whole body and partial models fit inside desktop and portrait camera view", () => {
  const models: ModelBounds[] = [
    { min: [-0.5, 0, -0.2], max: [0.5, 1.8, 0.2] },
    { min: [-0.2, 0.8, -0.1], max: [0.2, 1.6, 0.1] },
    { min: [-0.08, 0.85, -0.05], max: [0.08, 0.93, 0.06] },
  ];
  for (const bounds of models)
    for (const aspect of [0.55, 0.85, 1.8]) {
      const frame = frameModel(bounds, aspect);
      const camera = new PerspectiveCamera(34, aspect, 0.05, 30);
      camera.position.set(
        frame.center[0],
        frame.center[1],
        frame.center[2] + frame.distance,
      );
      camera.lookAt(...frame.center);
      camera.updateMatrixWorld();
      for (const x of [bounds.min[0], bounds.max[0]])
        for (const y of [bounds.min[1], bounds.max[1]])
          for (const z of [bounds.min[2], bounds.max[2]]) {
            const projected = new Vector3(x, y, z).project(camera);
            assert.ok(
              Math.abs(projected.x) < 0.8 && Math.abs(projected.y) < 0.8,
            );
            assert.ok(projected.z > -1 && projected.z < 1);
          }
    }
});
