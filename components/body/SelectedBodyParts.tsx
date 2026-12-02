import { X } from "lucide-react";
import { anatomyById } from "@/data/anatomyMeshRegistry";
import type { AnatomyId } from "@/types/anatomy";
export function SelectedBodyParts({
  selected,
  onRemove,
  onClear,
}: {
  selected: AnatomyId[];
  onRemove: (id: AnatomyId) => void;
  onClear: () => void;
}) {
  return (
    <section className="selected-panel">
      <div className="section-heading">
        <h2>
          선택한 위치 <span className="count-badge">{selected.length}</span>
        </h2>
        {selected.length > 0 && (
          <button className="text-button" onClick={onClear}>
            전체 해제
          </button>
        )}
      </div>
      <div aria-live="polite">
        {selected.length > 0 ? (
          <div className="selected-chips">
            {selected.map((id) => (
              <span className="selected-chip" key={id}>
                {anatomyById[id]?.displayNameKo ?? id}
                <button
                  aria-label={`${anatomyById[id]?.displayNameKo} 선택 해제`}
                  onClick={() => onRemove(id)}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <div className="empty-selection">
            <p>선택한 부위가 없습니다.</p>
            <span>인체를 누르거나 부위를 검색하세요.</span>
          </div>
        )}
      </div>
      <p className="selection-note">여러 부위를 함께 선택할 수 있습니다.</p>
      {selected.some((id) => !id.startsWith("BODY_")) && (
        <p className="layer-footnote">
          선택한 구조의 위치를 문진에 참고합니다. 구조 선택은 해당 장기에 질환이
          있다는 뜻이 아닙니다.
        </p>
      )}
    </section>
  );
}
