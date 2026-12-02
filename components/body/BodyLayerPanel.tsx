import type { Gender, LayerId, LayerState } from "@/types/anatomy";
import { LAYER_LABELS } from "@/constants/models";
import { ANATOMY_MODEL_REGISTRY } from "@/constants/anatomyModelRegistry";
export function BodyLayerPanel({
  gender,
  activeLayer,
  layers,
  onSelect,
  onOpacity,
}: {
  gender: Gender;
  activeLayer: LayerId;
  layers: LayerState;
  onSelect: (id: LayerId) => void;
  onOpacity: (id: LayerId, value: number) => void;
}) {
  return (
    <section className="anatomy-layer-panel">
      <div className="section-heading">
        <h2>신체 레이어</h2>
      </div>
      <div
        className="layer-list"
        role="radiogroup"
        aria-label="신체 레이어 선택"
      >
        {(Object.keys(LAYER_LABELS) as LayerId[]).map((id) => (
          <label
            className={`layer-option ${activeLayer === id ? "is-active" : ""}`}
            key={id}
          >
            <input
              type="radio"
              name="anatomy-layer"
              value={id}
              checked={activeLayer === id}
              aria-label={`${LAYER_LABELS[id]} 레이어`}
              onChange={() => onSelect(id)}
            />
            <span>{LAYER_LABELS[id]}</span>
            {ANATOMY_MODEL_REGISTRY[gender][id].status === "missing" && (
              <small>준비 중</small>
            )}
          </label>
        ))}
      </div>
      {ANATOMY_MODEL_REGISTRY[gender][activeLayer].coverageNote && (
        <p className="layer-footnote">
          {ANATOMY_MODEL_REGISTRY[gender][activeLayer].coverageNote}
        </p>
      )}
      {ANATOMY_MODEL_REGISTRY[gender][activeLayer].status === "ready" ? (
        <div className="opacity-control">
          <label htmlFor="layer-opacity">불투명도</label>
          <input
            id="layer-opacity"
            aria-label={`${LAYER_LABELS[activeLayer]} 불투명도`}
            type="range"
            min="10"
            max="100"
            value={Math.round(layers[activeLayer].opacity * 100)}
            onChange={(event) =>
              onOpacity(activeLayer, Number(event.target.value) / 100)
            }
          />
          <span>{Math.round(layers[activeLayer].opacity * 100)}%</span>
        </div>
      ) : (
        <p className="layer-footnote">실제 모델 등록 후 사용할 수 있습니다.</p>
      )}
    </section>
  );
}
