"use client";
import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { ModelBounds } from "@/types/anatomy";
import { frameModel } from "@/features/body-selector/viewer-framing";
import type { ViewCommand } from "./BodyViewControls";

const DEFAULT_BOUNDS: ModelBounds = {
  min: [-0.5, 0, -0.2],
  max: [0.5, 1.8, 0.2],
};
const INITIAL_TARGET: [number, number, number] = [0, 0.91, 0];

export function CameraControls({
  command,
  onRotate,
  bounds,
  focusTarget,
  context,
}: {
  command: { type: ViewCommand; tick: number };
  onRotate: (view: "front" | "back" | "free") => void;
  bounds?: ModelBounds;
  focusTarget?: [number, number, number];
  context: string;
}) {
  const ref = useRef<OrbitControlsImpl>(null);
  const lastCommand = useRef(command.tick);
  const { camera, invalidate, size } = useThree();
  const frame = useMemo(
    () =>
      focusTarget
        ? {
            center: focusTarget,
            distance: 0.45,
            minDistance: 0.15,
            maxDistance: 5.4,
          }
        : frameModel(bounds ?? DEFAULT_BOUNDS, size.width / size.height),
    [bounds, focusTarget, size.width, size.height],
  );

  useLayoutEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    const direction = camera.position.clone().sub(controls.target).normalize();
    controls.target.set(...frame.center);
    camera.position
      .copy(controls.target)
      .addScaledVector(direction, frame.distance);
    controls.update();
    invalidate();
  }, [frame, context, camera, invalidate]);

  useLayoutEffect(() => {
    const controls = ref.current;
    if (!controls || lastCommand.current === command.tick) return;
    lastCommand.current = command.tick;
    if (
      command.type === "front" ||
      command.type === "back" ||
      command.type === "reset"
    ) {
      controls.target.set(...frame.center);
      camera.position.set(
        frame.center[0],
        frame.center[1],
        frame.center[2] +
          (command.type === "back" ? -frame.distance : frame.distance),
      );
    } else {
      const offset = camera.position.clone().sub(controls.target);
      const distance = Math.max(
        frame.minDistance,
        Math.min(
          frame.maxDistance,
          offset.length() * (command.type === "zoomIn" ? 0.83 : 1.2),
        ),
      );
      camera.position
        .copy(controls.target)
        .add(offset.normalize().multiplyScalar(distance));
    }
    controls.update();
    invalidate();
  }, [command, frame, camera, invalidate]);

  return (
    <OrbitControls
      ref={ref}
      target={INITIAL_TARGET}
      enablePan={false}
      minDistance={frame.minDistance}
      maxDistance={frame.maxDistance}
      minPolarAngle={0.3}
      maxPolarAngle={Math.PI - 0.3}
      rotateSpeed={0.7}
      enableDamping
      dampingFactor={0.12}
      onChange={() => {
        const angle = Math.abs(ref.current?.getAzimuthalAngle() ?? 0);
        onRotate(
          angle < 0.04
            ? "front"
            : Math.abs(angle - Math.PI) < 0.04
              ? "back"
              : "free",
        );
      }}
    />
  );
}
