import type { Gender } from "@/types/anatomy";
export function GenderSelector({
  value,
  onChange,
}: {
  value: Gender;
  onChange: (gender: Gender) => void;
}) {
  return (
    <section className="gender-section">
      <div className="section-heading">
        <h3>신체 모델</h3>
        <span className="micro-text">성별</span>
      </div>
      <div className="segmented" aria-label="신체 모델 성별">
        {(["male", "female"] as const).map((gender) => (
          <button
            key={gender}
            aria-pressed={value === gender}
            className={value === gender ? "active" : ""}
            onClick={() => onChange(gender)}
          >
            <svg
              viewBox="0 0 20 24"
              width="17"
              height="20"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="10" cy="4" r="2.3" fill="currentColor" />
              <path
                d={
                  gender === "male"
                    ? "M6 9h8l1 7h-3v6H8v-6H5z"
                    : "M7 9h6l3 10h-4v3H8v-3H4z"
                }
                fill="currentColor"
              />
            </svg>
            {gender === "male" ? "남성" : "여성"}
          </button>
        ))}
      </div>
    </section>
  );
}
