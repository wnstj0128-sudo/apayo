import { ArrowLeft, ArrowRight, ClipboardList } from "lucide-react";
import {
  extractNarrativeFindings,
  getClinicalQuestions,
  isClinicalQuestionnaireComplete,
} from "@/features/disease-matching/clinical-engine";
import type { SymptomSession } from "@/types/clinical";
export function Questionnaire({
  session,
  onToggleFinding,
  onAnswer,
  onBack,
  onNext,
}: {
  session: SymptomSession;
  onToggleFinding: (id: string) => void;
  onAnswer: (id: string, value: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { answers } = session;
  const findings = extractNarrativeFindings(session.narrative);
  return (
    <section className="flow-card questionnaire">
      <div className="flow-icon">
        <ClipboardList size={24} />
      </div>
      <h1 tabIndex={-1}>증상을 조금 더 알려주세요</h1>
      <p className="flow-subtitle">
        선택한 증상을 이해하기 위한 몇 가지 질문이에요.
      </p>
      <p className="clinical-note">
        선택한 위치에 맞춘 질문입니다. 모르는 항목은 ‘잘 모르겠어요’를
        선택하세요. 인체 모델 선택만으로 임신 여부나 통증 원인을 판단하지
        않습니다.
      </p>
      {findings.length > 0 && (
        <fieldset className="finding-review">
          <legend>입력에서 읽은 증상</legend>
          <p>
            본인의 현재 증상과 다르면 선택을 해제해주세요. 아래 문진 답변이 우선
            반영됩니다.
          </p>
          <div>
            {findings.map((finding) => (
              <label key={finding.id}>
                <input
                  type="checkbox"
                  checked={
                    !(session.excludedFindings ?? []).includes(finding.id)
                  }
                  onChange={() => onToggleFinding(finding.id)}
                />
                <span>{finding.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="question-list">
        {getClinicalQuestions(session).map((question, index) => (
          <fieldset key={question.id}>
            <legend>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {question.label}
            </legend>
            <div className="answer-options">
              {question.options.map((option) => (
                <label
                  key={option}
                  className={answers[question.id] === option ? "selected" : ""}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option}
                    checked={answers[question.id] === option}
                    onChange={() => onAnswer(question.id, option)}
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="flow-actions">
        <button className="secondary-button" onClick={onBack}>
          <ArrowLeft size={16} />
          이전
        </button>
        <button
          className="primary-button"
          disabled={!isClinicalQuestionnaireComplete(session)}
          onClick={onNext}
        >
          위험 신호 확인
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
