"use client";
import { Canvas } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  Component,
  Suspense,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { CameraControls } from "./CameraControls";
import { Scan } from "lucide-react";
import { HumanModel } from "./HumanModel";
import { AnatomyModelBoundary } from "./AnatomyModelBoundary";
import { AnatomyDebug } from "./AnatomyDebug";
import { INITIAL_LAYERS } from "@/constants/models";
import type { ViewCommand } from "./BodyViewControls";
import type {
  AnatomyId,
  Gender,
  LayerState,
  LayerId,
  QualityPreference,
  ModelBounds,
} from "@/types/anatomy";
import { LAYER_LABELS } from "@/constants/models";
import {
  ANATOMY_MODEL_REGISTRY,
  resolveModel,
} from "@/constants/anatomyModelRegistry";
import { anatomyById } from "@/data/anatomyMeshRegistry";
import { useModelQuality } from "@/features/body-selector/use-model-quality";
import { AnatomyPlaceholder } from "./AnatomyPlaceholder";
// Stable configuration prevents React rerenders (hover/selection) from resetting the camera.
const CAMERA_CONFIG = {
  position: [0, 0.98, 3.45] as [number, number, number],
  fov: 34,
  near: 0.05,
  far: 30,
};
const GL_CONFIG = {
  antialias: true,
  alpha: true,
  powerPreference: "high-performance" as const,
};
function subscribeMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const motionSnapshot = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeDebug = () => () => {};
const debugSnapshot = () =>
  new URLSearchParams(window.location.search).get("anatomyDebug") === "true";
const ignoreReady = () => {};
// Canvas fallback is mounted as a native canvas child even with working WebGL.
// Keep it side-effect free; renderer failures are reported by ViewerBoundary.
function CanvasUnavailable() {
  return (
    <div className="canvas-fallback">
      3D를 사용할 수 없습니다. 부위 검색을 이용해주세요.
    </div>
  );
}
class ViewerBoundary extends Component<
  {
    children: React.ReactNode;
    onRetry: () => void;
    resetKey: string;
    onError: () => void;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  componentDidUpdate(previous: Readonly<{ resetKey: string }>) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey)
      this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? (
      <div className="canvas-fallback">
        <Scan size={32} />
        <strong>3D 화면을 불러오지 못했어요.</strong>
        <p>왼쪽 부위 검색으로 계속 선택할 수 있습니다.</p>
        <button
          className="secondary-button"
          onClick={() => {
            this.props.onRetry();
            this.setState({ failed: false });
          }}
        >
          다시 불러오기
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function BodyViewer({
  gender,
  layers,
  selected,
  onToggle,
  activeLayer,
  onSkin,
  view,
  command,
  onViewChange,
}: {
  gender: Gender;
  layers: LayerState;
  selected: AnatomyId[];
  onToggle: (id: AnatomyId) => void;
  activeLayer: LayerId;
  onSkin: () => void;
  view: string;
  command: { type: ViewCommand; tick: number };
  onViewChange: (view: "front" | "back" | "free") => void;
}) {
  const context = `${gender}-${activeLayer}`;
  const [hover, setHover] = useState<AnatomyId | null>(null),
    [isolation, setIsolation] = useState({ context, enabled: false }),
    [preference, setPreference] = useState<QualityPreference>("auto"),
    [loadedModel, setLoadedModel] = useState<{
      url: string;
      bounds: ModelBounds;
    } | null>(null);
  if (isolation.context !== context) setIsolation({ context, enabled: false });
  const autoQuality = useModelQuality();
  const quality =
    preference === "auto"
      ? gender === "female" &&
        activeLayer === "organs" &&
        autoQuality === "high"
        ? "medium"
        : autoQuality
      : preference;
  const model = resolveModel(gender, activeLayer, quality),
    missing = model === null;
  const modelKey = `${gender}-${activeLayer}-${quality}`;
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [stats, setStats] = useState("");
  const debug = useSyncExternalStore(
    subscribeDebug,
    debugSnapshot,
    () => false,
  );
  const failed = failedKey === modelKey;
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    motionSnapshot,
    () => false,
  );
  const ready = !missing && loadedModel?.url === model.variant.url;
  const onReady = useCallback(
    (url: string, bounds: ModelBounds) => setLoadedModel({ url, bounds }),
    [],
  );
  const focusedIds = useMemo(
    () =>
      selected.filter(
        (id) =>
          anatomyById[id]?.layer === activeLayer &&
          anatomyById[id]?.gender.includes(gender),
      ),
    [selected, activeLayer, gender],
  );
  const isolationActive =
    isolation.context === context &&
    isolation.enabled &&
    activeLayer !== "skin" &&
    focusedIds.length > 0;
  const focusTarget = useMemo(() => {
    if (!isolationActive) return undefined;
    const centers = focusedIds
      .map((id) => anatomyById[id]?.centers?.[gender])
      .filter((center): center is number[] => Boolean(center));
    if (!centers.length) return undefined;
    return [0, 1, 2].map(
      (axis) =>
        centers.reduce((sum, center) => sum + center[axis], 0) / centers.length,
    ) as [number, number, number];
  }, [isolationActive, focusedIds, gender]);
  const hoverLabel =
    hover && anatomyById[hover]?.layer === activeLayer
      ? anatomyById[hover].displayNameKo
      : null;
  return (
    <section
      className={`body-stage ${hoverLabel ? "is-hovering" : ""} ${missing ? "is-placeholder" : ""}`}
      aria-label="3D 인체 부위 선택"
      data-quality={quality}
      data-layer={activeLayer}
      data-gender={gender}
      data-isolated={isolationActive}
      data-model-state={
        missing
          ? "missing"
          : failed
            ? activeLayer === "skin"
              ? "error"
              : "fallback"
            : ready
              ? "ready"
              : "loading"
      }
      data-displayed-layer={failed ? "skin" : activeLayer}
    >
      <div className="viewer-topline">
        <span className="viewer-label">
          {LAYER_LABELS[activeLayer]} <span>/</span>{" "}
          {gender === "male" ? "남성" : "여성"}
        </span>
        <label className="quality-control">
          화질
          <select
            aria-label="모델 품질"
            value={preference}
            onChange={(event) =>
              setPreference(event.target.value as QualityPreference)
            }
          >
            <option value="auto">자동</option>
            <option value="high">높음</option>
            <option value="medium">균형</option>
            <option value="low">가볍게</option>
          </select>
        </label>
      </div>
      <div
        className="anatomy-side side-right"
        hidden={view === "free" || missing}
      >
        {view === "back" ? "L" : "R"}
        <span>{view === "back" ? "왼쪽" : "오른쪽"}</span>
      </div>
      <div
        className="anatomy-side side-left"
        hidden={view === "free" || missing}
      >
        {view === "back" ? "R" : "L"}
        <span>{view === "back" ? "오른쪽" : "왼쪽"}</span>
      </div>
      <div
        className="canvas-wrapper"
        data-testid="body-canvas"
        aria-hidden={missing}
      >
        <ViewerBoundary
          resetKey={modelKey}
          onError={() => setFailedKey(modelKey)}
          onRetry={() => {
            setFailedKey(null);
            setLoadedModel(null);
            Object.values(ANATOMY_MODEL_REGISTRY[gender]).forEach((asset) => {
              if (asset.status === "ready")
                Object.values(asset.variants).forEach((variant) =>
                  useGLTF.clear(variant.url),
                );
            });
          }}
        >
          <Canvas
            camera={CAMERA_CONFIG}
            dpr={quality === "low" ? 1 : quality === "medium" ? 1.3 : 1.6}
            frameloop="demand"
            gl={GL_CONFIG}
            fallback={<CanvasUnavailable />}
          >
            <ambientLight intensity={0.45} />
            <hemisphereLight args={["#ffffff", "#c9bbaa", 0.8]} />
            <directionalLight position={[-3, 5, 5]} intensity={2.1} />
            <directionalLight
              position={[3, 1, -3]}
              intensity={1}
              color="#f0f3ff"
            />
            <directionalLight position={[1, 2, 4]} intensity={0.4} />
            <Suspense
              fallback={
                activeLayer !== "skin" ? (
                  <Suspense fallback={null}>
                    <HumanModel
                      gender={gender}
                      layers={INITIAL_LAYERS}
                      selected={selected}
                      onToggle={onToggle}
                      onHover={setHover}
                      quality={quality}
                      onReady={ignoreReady}
                      reducedMotion
                    />
                  </Suspense>
                ) : null
              }
            >
              <AnatomyModelBoundary
                resetKey={`${modelKey}-${retry}`}
                onFailure={() => setFailedKey(modelKey)}
                fallback={
                  activeLayer !== "skin" ? (
                    <HumanModel
                      gender={gender}
                      layers={INITIAL_LAYERS}
                      selected={selected}
                      onToggle={onToggle}
                      onHover={setHover}
                      quality={quality}
                      onReady={ignoreReady}
                      reducedMotion
                    />
                  ) : null
                }
              >
                <HumanModel
                  gender={gender}
                  layers={layers}
                  selected={selected}
                  onToggle={onToggle}
                  onHover={setHover}
                  quality={quality}
                  onReady={onReady}
                  reducedMotion={reducedMotion}
                  isolatedIds={isolationActive ? focusedIds : undefined}
                />
              </AnatomyModelBoundary>
            </Suspense>
            <AnatomyDebug enabled={debug} onStats={setStats} />
            <CameraControls
              command={command}
              onRotate={onViewChange}
              focusTarget={focusTarget}
              context={context}
              bounds={
                loadedModel?.url === model?.variant.url
                  ? loadedModel?.bounds
                  : undefined
              }
            />
          </Canvas>
        </ViewerBoundary>
      </div>
      {!missing && <div className="ground-shadow" />}
      <div className="viewer-overlays">
        {!missing && !ready && !failed && (
          <div className="model-loading-overlay" role="status">
            <div className="model-loading">
              <span />
              {LAYER_LABELS[activeLayer]} 해부 모델을 불러오는 중입니다.
              <small>선택한 모델을 준비하고 있어요.</small>
            </div>
          </div>
        )}
        {hoverLabel && ready && (
          <div className="hover-label">
            <span className="blue-dot" />
            {hoverLabel}
            <small>{hover && anatomyById[hover]?.displayNameEn}</small>
            <span>클릭하여 선택 / 해제</span>
          </div>
        )}
      </div>
      {failed && (
        <div className="anatomy-error" role="alert">
          <strong>
            {LAYER_LABELS[activeLayer]} 모델을 불러오지 못했습니다.
          </strong>
          <button
            className="secondary-button"
            onClick={() => {
              if (model) useGLTF.clear(model.variant.url);
              setFailedKey(null);
              setLoadedModel(null);
              setRetry((n) => n + 1);
            }}
          >
            다시 불러오기
          </button>
          {activeLayer !== "skin" && (
            <button onClick={onSkin}>피부 보기</button>
          )}
        </div>
      )}
      {debug && (
        <details className="anatomy-debug">
          <summary>Anatomy debug · {quality}</summary>
          <p>{stats}</p>
          <p>{hover ?? selected.at(-1) ?? "선택 없음"}</p>
          <p>
            {hover && anatomyById[hover]?.meshName} ·{" "}
            {hover && anatomyById[hover]?.system}
          </p>
          <p>{model?.variant.url}</p>
        </details>
      )}
      {missing && <AnatomyPlaceholder layer={activeLayer} onSkin={onSkin} />}
      {!missing && (
        <div className="viewer-bottom">
          {activeLayer !== "skin" && (
            <button
              className="isolate-button"
              disabled={focusedIds.length === 0}
              aria-pressed={isolationActive}
              onClick={() =>
                setIsolation({ context, enabled: !isolationActive })
              }
            >
              {isolationActive ? "전체 구조 보기" : "선택 부위만 확대"}
            </button>
          )}
          <div className="viewer-instruction">
            <span>아픈 위치를 선택하세요</span>
          </div>
          <div className="gesture-hint">
            <span>드래그하여 회전</span>
            <i />
            <span>스크롤 / 두 손가락으로 확대</span>
          </div>
        </div>
      )}
    </section>
  );
}
