import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Info,
  MapPin,
  RotateCcw,
} from "lucide-react";
import { assessSymptoms } from "@/features/disease-matching/clinical-engine";
import { anatomyById } from "@/data/anatomyMeshRegistry";
import { CLINICAL_REVIEW_DATE } from "@/data/clinical-guides";
import type { SymptomSession } from "@/types/clinical";
import { RedFlagAlert } from "./RedFlagAlert";

export function SymptomResults({
  session,
  onBack,
  onEdit,
}: {
  session: SymptomSession;
  onBack: () => void;
  onEdit: () => void;
}) {
  const result = assessSymptoms(session);
  const urgent = result.urgency === "emergency";
  const selected = [...session.regions, ...(session.structureIds ?? [])];
  return (
    <section className="results-page">
      <div className="result-intro">
        <span className="eyebrow">SYMPTOM INSIGHTS</span>
        <h1 tabIndex={-1}>입력한 증상의 분석 결과</h1>
        <p>확인한 증상, 관련 정보와 다음 진료 단계를 정리했어요.</p>
      </div>
      {result.flags.length > 0 && (
        <RedFlagAlert flags={result.flags} urgency={result.urgency} />
      )}
      <section
        className={`care-summary ${urgent ? "urgent" : ""}`}
        aria-label="권장 진료 안내"
      >
        <span className="eyebrow">다음 단계</span>
        <h2>
          {urgent
            ? "지금 응급 평가가 필요합니다"
            : result.urgency === "today"
              ? "오늘 의료기관에 연락해 진료받으세요"
              : "지속되거나 반복되면 진료를 예약하세요"}
        </h2>
        <p>
          {urgent
            ? "질환 목록보다 응급 평가가 우선입니다. 119 또는 가까운 응급실에 도움을 요청하세요."
            : "통증이 심해지거나 새로운 위험 신호가 생기면 예약을 기다리지 말고 빠르게 진료받으세요."}
        </p>
        {!urgent && (
          <p>
            <strong>상담할 진료과</strong> ·{" "}
            {[
              ...new Set(result.matches.map((match) => match.guide.department)),
            ].join(" / ") || "가정의학과·내과"}
          </p>
        )}
        {urgent && (
          <a className="primary-button" href="tel:119">
            119에 전화하기
          </a>
        )}
      </section>
      <div className="clinical-note">
        <Info size={17} />
        <span>
          입력과 공개 의료 정보를 연결한 참고 안내이며 확정 진단이나 질병 확률이
          아닙니다. 자동 해석과 안내 규칙은 임상 검증 전입니다.
        </span>
      </div>
      <div className="session-summary">
        <MapPin size={18} />
        <div>
          <strong>
            {selected
              .map((id) => anatomyById[id]?.displayNameKo ?? id)
              .join(" · ")}
          </strong>
          <p>
            {[session.narrative, ...session.symptomChips]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <button className="text-button" onClick={onEdit}>
          입력 수정
        </button>
      </div>
      <section className="findings-summary" aria-label="분석에 반영한 증상">
        <h2>분석에 반영한 증상</h2>
        {result.findings.length ? (
          <ul>
            {result.findings.map((finding) => (
              <li key={finding.id}>
                <Check size={15} />
                <span>
                  {finding.label}
                  <small>
                    {finding.source === "questionnaire"
                      ? "문진"
                      : finding.source === "chip"
                        ? "증상 선택"
                        : "직접 입력"}{" "}
                    · {finding.evidence}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            구체적인 증상이 충분히 확인되지 않았습니다. 언제부터 어떻게 불편한지
            내용을 보완하거나 의료기관에 상담하세요.
          </p>
        )}
        {result.unrecognized && (
          <p className="clinical-note">
            작성한 문장을 충분히 해석하지 못했습니다. 반영된 문진 답변을
            확인하고, 빠진 증상은 의료진에게 직접 알려주세요.
          </p>
        )}
      </section>
      {!urgent && result.matches.length > 0 && (
        <>
          <h2 className="guide-heading">확인한 증상과 관련된 정보</h2>
          <p className="clinical-note">
            표시 순서는 질병 가능성 순위가 아닙니다. 선택한 부위나 장기만으로
            질환을 판단하지 않습니다.
          </p>
          <div className="disease-list">
            {result.matches.map(({ guide, findings }) => (
              <article className="disease-card clinical-guide" key={guide.id}>
                <div className="result-card-heading">
                  <div>
                    <span className="micro-label">관련 정보</span>
                    <h2>{guide.name}</h2>
                  </div>
                  <span className="care-badge">
                    {guide.urgency === "today" ? "오늘 진료 권장" : "진료 상담"}
                  </span>
                </div>
                <p>{guide.description}</p>
                <h3>이 정보가 표시된 이유</h3>
                <ul className="matching-features">
                  {findings.map((finding) => (
                    <li key={finding.id}>
                      <Check size={15} />
                      {finding.label}
                    </li>
                  ))}
                </ul>
                <div className="next-step">
                  <strong>{guide.department}</strong>
                  <p>{guide.nextStep}</p>
                </div>
                <div className="source-links">
                  {guide.sources.map((source) => (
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
              </article>
            ))}
          </div>
        </>
      )}
      {!urgent && result.matches.length === 0 && (
        <div className="no-results">
          <Info size={30} />
          <h2>현재 정보만으로 원인을 좁히기 어려워요</h2>
          <p>
            지원하는 정보와 맞는 특징이 충분하지 않습니다. 결과가 없다는 것은
            질환이나 위험이 없다는 의미가 아닙니다.
          </p>
          <p>증상을 더 구체적으로 적거나 의료기관에서 평가받으세요.</p>
        </div>
      )}
      <p className="results-note">
        의료 정보 출처 확인: {CLINICAL_REVIEW_DATE}. 증상·문진은 현재
        브라우저에서만 처리되며 외부 분석 서비스에 전송하지 않습니다.
      </p>
      <div className="flow-actions">
        <button className="secondary-button" onClick={onBack}>
          <ArrowLeft size={16} />
          위험 신호 다시 확인
        </button>
        <button className="secondary-button" onClick={onEdit}>
          <RotateCcw size={15} />
          증상 수정하기
        </button>
      </div>
    </section>
  );
}
