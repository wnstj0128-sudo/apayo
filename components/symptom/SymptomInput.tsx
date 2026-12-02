import { ArrowRight } from "lucide-react";
import { SymptomChips } from "./SymptomChips";
export function SymptomInput({
  value,
  onChange,
  chips,
  onToggleChip,
  canContinue,
  onContinue,
}: {
  value: string;
  onChange: (value: string) => void;
  chips: string[];
  onToggleChip: (value: string) => void;
  canContinue: boolean;
  onContinue: () => void;
}) {
  return (
    <section className="symptom-panel">
      <div className="section-heading">
        <h2>증상 입력</h2>
        <span className="required-mark">필수</span>
      </div>
      <label className="symptom-label" htmlFor="symptom">
        어떤 느낌으로 아픈가요?
      </label>
      <div className="textarea-wrap">
        <textarea
          id="symptom"
          value={value}
          maxLength={2000}
          onChange={(e) => onChange(e.target.value)}
          placeholder="언제부터, 어디가, 어떻게 아픈지 자유롭게 입력해주세요."
        />
        <span className="char-count">{value.length} / 2,000</span>
      </div>
      <p className="chip-label">자주 쓰는 증상</p>
      <SymptomChips selected={chips} onToggle={onToggleChip} />
      <button
        className="primary-button continue-button"
        disabled={!canContinue}
        onClick={onContinue}
      >
        증상 확인하기
        <ArrowRight size={18} />
      </button>
      <p className="input-hint">
        아픈 위치와 증상을 입력하면 시작할 수 있어요.
      </p>
      <div className="privacy-note">
        입력 내용은 현재 화면에서만 사용됩니다.
      </div>
    </section>
  );
}
