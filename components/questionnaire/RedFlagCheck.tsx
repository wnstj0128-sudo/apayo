import { ArrowLeft, ArrowRight, ShieldPlus, Check } from "lucide-react";
import { RED_FLAGS } from "@/data/mock-clinical";
import { RedFlagAlert } from "@/components/result/RedFlagAlert";
import type { CareUrgency } from "@/types/clinical";
export function RedFlagCheck({
  selected,
  none,
  onToggle,
  onNone,
  onBack,
  onNext,
  flags,
  urgency,
}: {
  selected: string[];
  none: boolean;
  onToggle: (id: string) => void;
  onNone: () => void;
  onBack: () => void;
  onNext: () => void;
  flags: string[];
  urgency: CareUrgency;
}) {
  return (
    <section className="flow-card">
      <div className="flow-icon">
        <ShieldPlus size={25} />
      </div>
      <h1 tabIndex={-1}>먼저, 위험 신호를 확인해요</h1>
      <p className="flow-subtitle">
        지금 아래 증상이 있다면 모두 선택해주세요.
      </p>
      <p className="mock-notice">
        현재 나타나는 증상을 직접 확인해주세요. ‘해당하지 않아요’를 선택해도
        입력·문진에서 확인된 위험 신호는 유지됩니다. 이 목록에 없는 위험도 있을
        수 있습니다.
      </p>
      <div className="red-flag-options">
        {RED_FLAGS.map((flag) => (
          <label
            key={flag.id}
            className={selected.includes(flag.id) ? "selected" : ""}
          >
            <input
              type="checkbox"
              checked={selected.includes(flag.id)}
              onChange={() => onToggle(flag.id)}
            />
            <span>{flag.label}</span>
          </label>
        ))}
        <label className={`none-option ${none ? "selected" : ""}`}>
          <input type="checkbox" checked={none} onChange={onNone} />
          <span>위 증상에 해당하지 않아요</span>
          <Check size={17} />
        </label>
      </div>
      {flags.length > 0 && <RedFlagAlert flags={flags} urgency={urgency} />}
      <div className="flow-actions">
        <button className="secondary-button" onClick={onBack}>
          <ArrowLeft size={16} />
          이전
        </button>
        <button
          className="primary-button"
          disabled={selected.length === 0 && !none}
          onClick={onNext}
        >
          증상 분석 결과 보기
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
