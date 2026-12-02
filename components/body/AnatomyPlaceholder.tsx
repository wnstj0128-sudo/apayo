import type { LayerId } from "@/types/anatomy";
import { LAYER_LABELS } from "@/constants/models";
export function AnatomyPlaceholder({
  layer,
  onSkin,
}: {
  layer: LayerId;
  onSkin: () => void;
}) {
  return (
    <div
      className="anatomy-placeholder"
      role="status"
      aria-label={`${LAYER_LABELS[layer]} 개발용 Placeholder`}
    >
      <span className="placeholder-label">개발용 Placeholder</span>
      <h2>{LAYER_LABELS[layer]} 모델 준비 중</h2>
      <p>
        검증된 해부학 모델이 아직 등록되지 않았습니다.
        <br />
        현재 이 레이어에서는 구조를 보거나 선택할 수 없습니다.
      </p>
      <button className="secondary-button" onClick={onSkin}>
        피부에서 부위 선택하기
      </button>
    </div>
  );
}
