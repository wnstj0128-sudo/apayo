"use client";
import { useState } from "react";
import Link from "next/link";
import { APYLogo } from "./APYLogo";
import { Modal } from "@/components/ui/Modal";
export function AppHeader() {
  const [help, setHelp] = useState(false);
  return (
    <>
      <header className="app-header">
        <Link href="/" aria-label="APAYO 홈">
          <APYLogo />
        </Link>
        <nav aria-label="주 메뉴">
          <Link className="header-link nav-current" href="/">
            증상 확인
          </Link>
          <button className="header-link" onClick={() => setHelp(true)}>
            이용 안내
          </button>
        </nav>
      </header>
      {help && (
        <Modal title="APAYO 이용 안내" onClose={() => setHelp(false)}>
          <ol className="help-list">
            <li>
              인체를 회전하고 아픈 부위를 선택하세요. 여러 부위를 선택할 수
              있습니다.
            </li>
            <li>언제부터 어떻게 아픈지 입력하고 추가 질문에 답하세요.</li>
            <li>
              입력에서 읽은 증상과 위험 신호를 확인하고 관련 정보·진료 안내를
              살펴보세요.
            </li>
          </ol>
          <p>
            <a
              href="/anatomy-attribution.html"
              target="_blank"
              rel="noreferrer"
            >
              해부 모델 출처 및 라이선스
            </a>
          </p>
          <p>
            좌우는 화면이 아닌 <strong>본인의 몸 기준</strong>입니다. 검색과
            부위 목록으로도 선택할 수 있습니다.
          </p>
          <p className="notice">
            v0.4는 BodyParts3D와 Human Reference Atlas의 실제 해부 모델을
            제공합니다. 여성 근육·골격은 원본에 포함된 일부 구조만 지원합니다.
            자궁·난소·유방은 바로 선택하거나 검색할 수 있습니다. 증상과 문진을
            공개 의료 정보에 연결하며 각 결과에 출처와 반영한 증상을 표시합니다.
            자동 해석과 안내 규칙은 임상 검증 전이며 의료진의 진단을 대신하지
            않습니다. 입력은 현재 브라우저에서 처리하고 저장하지 않으며,
            새로고침하면 초기화됩니다.
          </p>
        </Modal>
      )}
    </>
  );
}
