"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Disclaimer } from "@/components/layout/Disclaimer";
import { BodyLayerPanel } from "@/components/body/BodyLayerPanel";
import { GenderSelector } from "@/components/body/GenderSelector";
import { BodySearch } from "@/components/body/BodySearch";
import { SelectedBodyParts } from "@/components/body/SelectedBodyParts";
import { SymptomInput } from "@/components/symptom/SymptomInput";
import { Questionnaire } from "@/components/questionnaire/Questionnaire";
import { RedFlagCheck } from "@/components/questionnaire/RedFlagCheck";
import { Results } from "@/components/result/Results";
import { INITIAL_LAYERS } from "@/constants/models";
import { activateLayer } from "@/features/body-selector/anatomy-state";
import {
  anatomyById,
  toggleAnatomySelection,
} from "@/data/anatomyMeshRegistry";
import {
  BodyViewControls,
  type ViewCommand,
} from "@/components/body/BodyViewControls";
import { toggleRegion } from "@/data/body-regions";
import {
  assessSymptoms,
  canAssessSession,
} from "@/features/disease-matching/clinical-engine";
import { RedFlagAlert } from "@/components/result/RedFlagAlert";
import type {
  AnatomyId,
  BodyPartId,
  Gender,
  LayerId,
  LayerState,
} from "@/types/anatomy";
import type { SymptomSession } from "@/types/clinical";
const BodyViewer = dynamic(() => import("@/components/body/BodyViewer"), {
  ssr: false,
  loading: () => (
    <div className="body-stage canvas-fallback">
      <span className="loading-dot" />
      3D 인체를 준비하고 있어요
    </div>
  ),
});
const steps = [
  "위치·증상 선택",
  "추가 문진",
  "위험 신호 확인",
  "증상 분석 결과",
];
export function ApayoApp() {
  const [step, setStep] = useState(0),
    [gender, setGender] = useState<Gender>("male"),
    [layers, setLayers] = useState<LayerState>(INITIAL_LAYERS),
    [activeLayer, setActiveLayer] = useState<LayerId>("skin"),
    [structureSelections, setStructureSelections] = useState<AnatomyId[]>([]),
    [view, setView] = useState<"front" | "back" | "free">("front"),
    [command, setCommand] = useState<{ type: ViewCommand; tick: number }>({
      type: "front",
      tick: 0,
    }),
    [none, setNone] = useState(false);
  const [session, setSession] = useState<SymptomSession>({
    regions: [],
    narrative: "",
    symptomChips: [],
    answers: {},
    redFlags: [],
  });
  const mainRef = useRef<HTMLElement>(null),
    previousStep = useRef(0);
  useEffect(() => {
    if (previousStep.current !== step) {
      window.scrollTo({ top: 0, behavior: "instant" });
      mainRef.current?.querySelector("h1")?.focus({ preventScroll: true });
      previousStep.current = step;
    }
  }, [step]);
  const toggle = (id: BodyPartId) =>
    setSession((current) => ({
      ...current,
      regions: toggleRegion(current.regions, id),
    }));
  const selectLayer = (id: LayerId) => {
    setActiveLayer(id);
    setLayers((current) => activateLayer(current, id));
  };
  const toggleStructure = (id: AnatomyId) => {
    if (id.startsWith("BODY_")) toggle(id as BodyPartId);
    else
      setStructureSelections((current) => toggleAnatomySelection(current, id));
  };
  const selected: AnatomyId[] = useMemo(
    () => [...session.regions, ...structureSelections],
    [session.regions, structureSelections],
  );
  const clinicalSession = {
    ...session,
    gender,
    structureIds: structureSelections,
  };
  const assessment = assessSymptoms(clinicalSession);
  const changeGender = (next: Gender) => {
    setGender(next);
    setStructureSelections((current) =>
      current.filter((id) => anatomyById[id]?.gender.includes(next)),
    );
  };
  return (
    <>
      <AppHeader />
      <main
        ref={mainRef}
        className={step === 0 ? "main-selector" : "main-flow"}
      >
        <div className="page-topbar">
          <div className="workspace-label">증상 확인</div>
          <ol className="progress-steps" aria-label="증상 확인 진행 단계">
            {steps.map((label, index) => (
              <li
                key={label}
                aria-current={step === index ? "step" : undefined}
                className={
                  step === index ? "current" : index < step ? "done" : ""
                }
              >
                <span className="step-number">
                  {index < step ? <Check size={12} /> : index + 1}
                </span>
                <span>{label}</span>
                {index < 3 && <ChevronRight size={12} />}
              </li>
            ))}
          </ol>
        </div>
        {step < 2 && assessment.flags.length > 0 && (
          <RedFlagAlert flags={assessment.flags} urgency={assessment.urgency} />
        )}
        {step === 0 ? (
          <>
            <div className="page-intro">
              <div className="intro-title">
                <h1 tabIndex={-1}>
                  어디가 아픈가요<span>?</span>
                </h1>
                <p>아픈 위치를 선택하고 현재 증상을 알려주세요.</p>
              </div>
            </div>
            <div className="selector-grid">
              <aside className="settings-column">
                <div className="panel settings-panel">
                  <BodyLayerPanel
                    gender={gender}
                    activeLayer={activeLayer}
                    layers={layers}
                    onSelect={selectLayer}
                    onOpacity={(id, opacity) =>
                      setLayers((current) => ({
                        ...current,
                        [id]: { ...current[id], opacity },
                      }))
                    }
                  />
                  <GenderSelector value={gender} onChange={changeGender} />
                  {gender === "female" && (
                    <section
                      className="female-shortcuts"
                      aria-label="여성 부위 바로 선택"
                    >
                      <h3>여성 부위</h3>
                      <p>장기 보기에서 구조를 선택합니다.</p>
                      <div>
                        {(
                          [
                            "ORGAN_UTERUS",
                            "ORGAN_OVARY_LEFT",
                            "ORGAN_OVARY_RIGHT",
                            "ORGAN_BREAST_LEFT",
                            "ORGAN_BREAST_RIGHT",
                          ] as AnatomyId[]
                        ).map((id) => (
                          <button
                            key={id}
                            aria-pressed={selected.includes(id)}
                            onClick={() => {
                              selectLayer("organs");
                              toggleStructure(id);
                            }}
                          >
                            {anatomyById[id]?.displayNameKo ?? id}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                  <BodySearch
                    selected={selected}
                    onToggle={toggleStructure}
                    layer={activeLayer}
                    gender={gender}
                  />
                  <section className="view-section">
                    <div className="section-heading">
                      <h3>보기</h3>
                    </div>
                    <BodyViewControls
                      view={view}
                      onCommand={(type) => {
                        setCommand((current) => ({
                          type,
                          tick: current.tick + 1,
                        }));
                      }}
                    />
                    <p className="view-help">드래그로 회전 · 스크롤로 확대</p>
                  </section>
                </div>
                <div className="selection-help">
                  <p>
                    좌우는 <strong>본인의 몸 기준</strong>입니다.
                  </p>
                </div>
              </aside>
              <BodyViewer
                gender={gender}
                layers={layers}
                selected={selected}
                onToggle={toggleStructure}
                activeLayer={activeLayer}
                onSkin={() => selectLayer("skin")}
                view={view}
                command={command}
                onViewChange={setView}
              />
              <aside className="input-column">
                <div className="panel">
                  <SelectedBodyParts
                    selected={selected}
                    onRemove={toggleStructure}
                    onClear={() => {
                      setSession((current) => ({ ...current, regions: [] }));
                      setStructureSelections([]);
                    }}
                  />
                  <SymptomInput
                    value={session.narrative}
                    onChange={(narrative) =>
                      setSession((current) => ({
                        ...current,
                        narrative,
                        excludedFindings: [],
                      }))
                    }
                    chips={session.symptomChips}
                    onToggleChip={(chip) =>
                      setSession((current) => ({
                        ...current,
                        symptomChips: current.symptomChips.includes(chip)
                          ? current.symptomChips.filter((c) => c !== chip)
                          : [...current.symptomChips, chip],
                      }))
                    }
                    canContinue={canAssessSession(clinicalSession)}
                    onContinue={() => setStep(1)}
                  />
                </div>
              </aside>
            </div>
          </>
        ) : step === 1 ? (
          <Questionnaire
            session={clinicalSession}
            onToggleFinding={(id) =>
              setSession((current) => ({
                ...current,
                excludedFindings: (current.excludedFindings ?? []).includes(id)
                  ? current.excludedFindings?.filter((value) => value !== id)
                  : [...(current.excludedFindings ?? []), id],
              }))
            }
            onAnswer={(id, value) =>
              setSession((current) => ({
                ...current,
                answers: { ...current.answers, [id]: value },
              }))
            }
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
          />
        ) : step === 2 ? (
          <RedFlagCheck
            selected={session.redFlags}
            none={none}
            flags={assessment.flags}
            urgency={assessment.urgency}
            onToggle={(id) => {
              setNone(false);
              setSession((current) => ({
                ...current,
                redFlags: current.redFlags.includes(id)
                  ? current.redFlags.filter((flag) => flag !== id)
                  : [...current.redFlags, id],
              }));
            }}
            onNone={() => {
              setNone(!none);
              setSession((current) => ({ ...current, redFlags: [] }));
            }}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        ) : (
          <Results
            session={clinicalSession}
            onBack={() => setStep(2)}
            onEdit={() => setStep(0)}
          />
        )}
      </main>
      <Disclaimer />
    </>
  );
}
