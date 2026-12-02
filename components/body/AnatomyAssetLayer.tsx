"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Mesh,
  MeshStandardMaterial,
  Color,
  Box3,
  Matrix4,
  Quaternion,
  Euler,
  Vector3,
  type Material,
  type WebGLRenderer,
} from "three";
import { KTX2Loader, type GLTFLoader } from "three-stdlib";
import { MeshBVH, acceleratedRaycast, CENTER } from "three-mesh-bvh";
import { ANATOMY_RESOURCES } from "@/constants/anatomyModelRegistry";
import { anatomyById, resolveAnatomyId } from "@/data/anatomyMeshRegistry";
import type {
  AnatomyId,
  AnatomyModelAsset,
  ModelVariant,
  ModelBounds,
} from "@/types/anatomy";
const transcoders = new WeakMap<WebGLRenderer, KTX2Loader>();
const PICKED_EMISSIVE = new Color("#1463ff"),
  HOVER_EMISSIVE = new Color("#263a4c");
function ktx2For(renderer: WebGLRenderer) {
  let loader = transcoders.get(renderer);
  if (!loader) {
    loader = new KTX2Loader()
      .setTranscoderPath(ANATOMY_RESOURCES.ktx2TranscoderPath)
      .detectSupport(renderer);
    transcoders.set(renderer, loader);
  }
  return loader;
}
function cloneMaterial(material: Material, skin: boolean) {
  const copy = material.clone();
  if (copy instanceof MeshStandardMaterial && skin) {
    copy.metalness = 0;
    copy.roughness = 0.86;
    copy.envMapIntensity = 0.3;
  }
  return copy;
}
/** Imperative Three.js animation; only locally cloned GPU materials are mutated. */
function updateMaterial(
  material: Material,
  original: Material,
  alpha: number,
  picked: boolean,
  over: boolean,
) {
  material.transparent = alpha < 1 || original.transparent;
  material.opacity = original.opacity * alpha;
  material.depthWrite = alpha > 0.5 && original.depthWrite;
  if (
    material instanceof MeshStandardMaterial &&
    original instanceof MeshStandardMaterial
  ) {
    // Preserve tissue base colour, vertex colours and maps while selected.
    material.color.copy(original.color);
    material.emissive.copy(
      picked ? PICKED_EMISSIVE : over ? HOVER_EMISSIVE : original.emissive,
    );
    material.emissiveIntensity = picked
      ? 0.22
      : over
        ? 0.045
        : original.emissiveIntensity;
  }
}
export function AnatomyAssetLayer({
  asset,
  variant,
  opacity,
  selected,
  onToggle,
  onHover,
  onReady,
  reducedMotion = false,
  isolatedIds,
}: {
  asset: AnatomyModelAsset;
  variant: ModelVariant;
  opacity: number;
  selected: AnatomyId[];
  onToggle: (id: AnatomyId) => void;
  onHover: (id: AnatomyId | null) => void;
  onReady: (url: string, bounds: ModelBounds) => void;
  reducedMotion?: boolean;
  isolatedIds?: AnatomyId[];
}) {
  const renderer = useThree((state) => state.gl),
    invalidate = useThree((state) => state.invalidate);
  const extend = useCallback(
    (loader: GLTFLoader) => {
      loader.setKTX2Loader(ktx2For(renderer));
    },
    [renderer],
  );
  const { scene } = useGLTF(
    variant.url,
    ANATOMY_RESOURCES.dracoDecoderPath,
    true,
    extend,
  );
  const hovered = useRef<AnatomyId | null>(null),
    elapsed = useRef(0);
  const meshes = useMemo(() => {
    scene.updateMatrixWorld(true);
    const entries: {
      key: string;
      geometry: Mesh["geometry"];
      matrix: Mesh["matrixWorld"];
      id: AnatomyId | null;
      materials: Material[];
      source: Material[];
    }[] = [];
    scene.traverse((object) => {
      if (object instanceof Mesh) {
        if ("isSkinnedMesh" in object && object.isSkinnedMesh)
          throw new Error(
            "Animated/skinned anatomy requires a skeleton-aware adapter.",
          );
        const source = Array.isArray(object.material)
          ? object.material
          : [object.material];
        if (!object.geometry.boundsTree)
          object.geometry.boundsTree = new MeshBVH(object.geometry, {
            strategy: CENTER,
            maxLeafTris: 12,
          });
        entries.push({
          key: object.uuid,
          geometry: object.geometry,
          matrix: object.matrixWorld.clone(),
          id: resolveAnatomyId(
            object.name,
            object.userData,
            asset.layer,
            asset.meshMap,
          ),
          source,
          materials: source.map((m) =>
            cloneMaterial(m, asset.material === "skin-pbr"),
          ),
        });
      }
    });
    return entries;
  }, [scene, asset]);
  // Three materials are imperative GPU handles; frame updates operate through a ref.
  const meshHandles = useRef<typeof meshes>([]);
  const bounds = useMemo(() => {
    const box = new Box3().setFromObject(scene);
    const transform = asset.transform;
    box.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...(transform?.position ?? [0, 0, 0])),
        new Quaternion().setFromEuler(
          new Euler(...(transform?.rotation ?? [0, 0, 0])),
        ),
        new Vector3().setScalar(transform?.scale ?? 1),
      ),
    );
    return { min: box.min.toArray(), max: box.max.toArray() } as ModelBounds;
  }, [scene, asset]);
  useEffect(() => {
    meshHandles.current = meshes;
    onReady(variant.url, bounds);
    invalidate();
    return () => {
      meshHandles.current = [];
      meshes.forEach((mesh) =>
        mesh.materials.forEach((material) => material.dispose()),
      );
    };
  }, [meshes, variant.url, bounds, onReady, invalidate]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  useFrame((_, delta) => {
    elapsed.current = Math.min(0.28, elapsed.current + delta);
    const fade = reducedMotion ? 1 : Math.min(1, elapsed.current / 0.28);
    for (const mesh of meshHandles.current)
      for (let i = 0; i < mesh.materials.length; i++) {
        const material = mesh.materials[i],
          original = mesh.source[i];
        updateMaterial(
          material,
          original,
          opacity * fade,
          mesh.id !== null && selectedSet.has(mesh.id),
          mesh.id !== null && hovered.current === mesh.id,
        );
      }
    if (fade < 1) invalidate();
  });
  const click = (event: ThreeEvent<MouseEvent>, id: AnatomyId | null) => {
    event.stopPropagation();
    if (event.delta <= 5 && id) onToggle(id);
  };
  return (
    <group
      position={asset.transform?.position}
      rotation={asset.transform?.rotation}
      scale={asset.transform?.scale ?? 1}
      dispose={null}
    >
      {meshes
        .filter(
          (mesh) =>
            !isolatedIds?.length ||
            (mesh.id !== null && isolatedIds.includes(mesh.id)),
        )
        .map((mesh) => (
          <mesh
            key={mesh.key}
            name={mesh.id ?? mesh.key}
            geometry={mesh.geometry}
            matrix={mesh.matrix}
            matrixAutoUpdate={false}
            frustumCulled
            raycast={acceleratedRaycast}
            material={
              mesh.materials.length === 1 ? mesh.materials[0] : mesh.materials
            }
            onClick={(event) => click(event, mesh.id)}
            onPointerOver={(event) => {
              event.stopPropagation();
              hovered.current = mesh.id;
              onHover(mesh.id);
              invalidate();
            }}
            onPointerOut={() => {
              hovered.current = null;
              onHover(null);
              invalidate();
            }}
            userData={{
              anatomyId: mesh.id,
              sourceName: mesh.id ? anatomyById[mesh.id]?.meshName : mesh.key,
              layer: asset.layer,
              displayName: mesh.id
                ? anatomyById[mesh.id].displayNameKo
                : undefined,
            }}
          />
        ))}
    </group>
  );
}
