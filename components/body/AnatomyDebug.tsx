"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Mesh,
  Raycaster,
  Vector2,
  Vector3,
  Box3,
  MeshStandardMaterial,
} from "three";
export interface AnatomyTelemetry {
  reset: () => void;
  triangles: number;
  drawCalls: number;
  geometries: number;
  textures: number;
  fps: number;
  frameTimes: number[];
  raycastMs: number[];
  project: (id: string) => { x: number; y: number } | null;
  projectPoint: (point: [number, number, number]) => { x: number; y: number };
  pick: (
    x: number,
    y: number,
  ) => { id: string | null; ms: number; color: string | null };
}
declare global {
  interface Window {
    __APAYO_ANATOMY__?: AnatomyTelemetry;
  }
}
function configureRaycaster(r: Raycaster) {
  (r as Raycaster & { firstHitOnly: boolean }).firstHitOnly = true;
}
export function AnatomyDebug({
  enabled,
  onStats,
}: {
  enabled: boolean;
  onStats: (stats: string) => void;
}) {
  const { gl, scene, camera, raycaster } = useThree();
  const elapsed = useRef(0),
    frames = useRef<number[]>([]),
    skipFrame = useRef(true);
  useEffect(() => {
    configureRaycaster(raycaster);
  }, [raycaster]);
  useEffect(() => {
    if (!enabled) return;
    const state: AnatomyTelemetry = {
      reset() {
        frames.current = [];
        skipFrame.current = true;
      },
      triangles: 0,
      drawCalls: 0,
      geometries: 0,
      textures: 0,
      fps: 0,
      frameTimes: [],
      raycastMs: [],
      projectPoint(point) {
        const v = new Vector3(...point).project(camera);
        const r = gl.domElement.getBoundingClientRect();
        return {
          x: r.x + ((v.x + 1) * r.width) / 2,
          y: r.y + ((1 - v.y) * r.height) / 2,
        };
      },
      project(id) {
        const objects: Mesh[] = [];
        scene.traverse((o) => {
          if (o instanceof Mesh && o.userData.anatomyId === id) objects.push(o);
        });
        if (!objects.length) return null;
        const bounds = new Box3().setFromObject(objects[0]),
          v = bounds.getCenter(new Vector3()).project(camera),
          r = gl.domElement.getBoundingClientRect();
        return {
          x: r.x + ((v.x + 1) * r.width) / 2,
          y: r.y + ((1 - v.y) * r.height) / 2,
        };
      },
      pick(x, y) {
        const r = gl.domElement.getBoundingClientRect(),
          start = performance.now();
        raycaster.setFromCamera(
          new Vector2(
            ((x - r.x) / r.width) * 2 - 1,
            (-(y - r.y) / r.height) * 2 + 1,
          ),
          camera,
        );
        const hit = raycaster
          .intersectObjects(scene.children, true)
          .find((h) => h.object.userData.anatomyId);
        const ms = performance.now() - start;
        state.raycastMs.push(ms);
        if (state.raycastMs.length > 200) state.raycastMs.shift();
        const mesh = hit?.object as Mesh | undefined,
          material =
            mesh &&
            (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material);
        return {
          id: mesh?.userData.anatomyId ?? null,
          ms,
          color:
            material instanceof MeshStandardMaterial
              ? material.color.getHexString()
              : null,
        };
      },
    };
    window.__APAYO_ANATOMY__ = state;
    return () => {
      delete window.__APAYO_ANATOMY__;
    };
  }, [enabled, scene, camera, gl, raycaster]);
  useFrame((_, delta) => {
    if (!enabled || !window.__APAYO_ANATOMY__) return;
    if (skipFrame.current) {
      skipFrame.current = false;
    } else if (delta > 0) {
      frames.current.push(delta * 1000);
      if (frames.current.length > 240) frames.current.shift();
    }
    elapsed.current += delta;
    const t = window.__APAYO_ANATOMY__;
    t.triangles = gl.info.render.triangles;
    t.drawCalls = gl.info.render.calls;
    t.geometries = gl.info.memory.geometries;
    t.textures = gl.info.memory.textures;
    t.frameTimes = [...frames.current];
    t.fps = frames.current.length
      ? 1000 /
        (frames.current.reduce((s, n) => s + n, 0) / frames.current.length)
      : 0;
    if (elapsed.current > 0.5) {
      elapsed.current = 0;
      onStats(
        `${t.triangles.toLocaleString()} triangles · ${t.drawCalls} draw calls · ${t.fps.toFixed(1)} FPS`,
      );
    }
  });
  return null;
}
