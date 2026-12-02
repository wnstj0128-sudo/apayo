"use client";
import { useState } from "react";
import { ArrowUpRight, Check, BookOpen } from "lucide-react";
import type { DiseaseMatch } from "@/types/clinical";
import { Modal } from "@/components/ui/Modal";
export function DiseaseResultCard({
  match,
  index,
}: {
  match: DiseaseMatch;
  index: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <article className="disease-card">
        <div className="result-card-heading">
          <span className="result-number">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div>
            <span className="micro-label">관련 질환 정보</span>
            <h2>{match.disease.name}</h2>
          </div>
          <span
            className={`match-level ${match.level === "높음" ? "high" : ""}`}
          >
            증상 일치도 · {match.level}
          </span>
        </div>
        <div className="result-card-body">
          <section>
            <h3>일치하는 특징</h3>
            <ul className="matching-features">
              {match.matchingFeatures.map((feature) => (
                <li key={feature}>
                  <Check size={15} />
                  {feature}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3>추가로 나타날 수 있는 증상</h3>
            <div className="possible-symptoms">
              {match.disease.possibleSymptoms.map((symptom) => (
                <span key={symptom}>{symptom}</span>
              ))}
            </div>
          </section>
        </div>
        <button className="disease-detail-button" onClick={() => setOpen(true)}>
          <BookOpen size={15} />
          질환 정보 보기
          <ArrowUpRight size={16} />
        </button>
      </article>
      {open && (
        <Modal title={match.disease.name} onClose={() => setOpen(false)}>
          <p className="modal-description">{match.disease.description}</p>
          <h3>해당 질환에서 나타날 수 있는 증상</h3>
          <ul>
            {match.disease.possibleSymptoms.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <div className="notice">
            현재 개발용 예시 데이터입니다. 실제 질환 여부는 의료기관에서
            확인해야 합니다.
          </div>
          <div className="source-links">
            {match.disease.sources.map((source) => (
              <a
                key={source.url}
                href={source.url}
                target="_blank"
                rel="noreferrer"
              >
                {source.title}
                <ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
