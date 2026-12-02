import { Check } from "lucide-react";
export const SYMPTOM_CHIPS = [
  "욱신거림",
  "찌르는 듯함",
  "화끈거림",
  "저림",
  "당김",
  "눌렀을 때 아픔",
  "움직일 때 아픔",
  "가려움",
  "부음",
];
export function SymptomChips({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="symptom-chips">
      {SYMPTOM_CHIPS.map((chip) => (
        <button
          key={chip}
          type="button"
          aria-pressed={selected.includes(chip)}
          onClick={() => onToggle(chip)}
        >
          {selected.includes(chip) ? <Check size={12} /> : null} {chip}
        </button>
      ))}
    </div>
  );
}
