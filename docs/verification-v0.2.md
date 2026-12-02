# APAYO v0.2 검증 기록

검증일: 2026-10-01. 프로젝트: `.`.

Windows / Node.js 24.18.0 / Next.js 16.3.6 / Microsoft Edge headless + SwiftShader 환경에서 확인했습니다. 기존 프로젝트를 수정했고 기존 원본 GLB, 질환 mock 데이터/엔진, 단위 테스트 9개를 보존했습니다.

| 검사             | 최종 결과                                | 로그                           |
| ---------------- | ---------------------------------------- | ------------------------------ |
| TypeScript       | 오류 없음, exit 0                        | `artifacts/typecheck-v0.2.log` |
| ESLint           | 오류·경고 없음, exit 0                   | `artifacts/lint-v0.2.log`      |
| Unit             | 16/16 통과                               | `artifacts/unit-v0.2.log`      |
| Browser / E2E    | 10/10 통과, 27.7초                       | `artifacts/e2e-v0.2.log`       |
| Production Build | 성공, exit 0, `/` 정적 생성              | `artifacts/build-v0.2.log`     |
| 화면 확인        | 수집된 JS/console 오류 0, 가로 넘침 없음 | `artifacts/visual-v0.2.log`    |

최종 E2E 및 첫 화면 캡처는 `next start --hostname 127.0.0.1 --port 3002`로 실행한 **Production Build**를 대상으로 했습니다. 자동 재시도 옵션 없이 10개 모두 첫 시도에 통과했습니다.

## 보존 기능

- 남녀 GLB, 실제 mesh raycast, 27개 표면 ID, 다중 선택과 재클릭/칩/전체 해제.
- 마우스·터치 회전, 확대/축소, 앞면·뒷면·초기화, 피부 불투명도.
- 검색·키보드 입력, 증상 텍스트·칩, 문진, 위험 신호, 기존 개발용 질환 예시·상세·입력 수정.
- 모델 요청 실패 후 재시도, 오류 상태에서도 표면 검색 사용.

## v0.2 추가 검증

- 94개 registry 정의의 ID 중복, 유효한 표면 관계, 레이어별 prefix.
- 명시적 mesh map / extras / 이름 매핑, 미등록·잘못된 레이어 ID 거부.
- 표면 및 내부 구조의 다중 선택 데이터 처리, 한국어/영어 구조 검색.
- single layer 전환 중 각 레이어 opacity 보존, 기기별 quality 선택 정책.
- 미등록 레이어가 피부 모델이나 임의 URL로 대체되지 않음.
- 남성·여성 × High/Medium/Low GLB 6개: 기존 27개 ID, Draco, vertex base color, normal/roughness map, 실제 삼각형/파일 크기 검증.
- 실제 브라우저에서 6개 LOD 디코딩 및 성별/품질 교체 시 Canvas 인스턴스·뒷면 카메라·선택 상태 유지.
- 근육·골격·장기의 개발용 Placeholder, 비활성 검색, 피부로 복귀 후 선택 유지.
- WebGL을 사용할 수 없는 환경에서 무한 로딩 없이 안내·검색 제공.
- 로컬 Draco 요청 확인. 이번에 KTX2 에셋을 사용하거나 KTX2 디코딩을 실증한 것은 아닙니다.

## 반응형 및 화면

1920 / 1440 / 1024 / 820 / 768 / 700 / 390 / 320px에서 가로 넘침이 없고 Canvas 높이 >350px, 너비 >200px를 확인했습니다. 모바일에서는 Viewer가 설정 패널보다 위에 배치됩니다.

- [첫 화면 Desktop](../artifacts/apayo-v0.2-desktop.png): 1440px, Canvas 약 669×692px.
- [첫 화면 Mobile](../artifacts/apayo-v0.2-mobile.png): 390px, 모델 로딩 완료 후 전체 페이지 캡처.
- [선택 Highlight](../artifacts/desktop-selected.png)
- [여성 모델 뒷면](../artifacts/female-back.png)
- [Tablet](../artifacts/tablet.png)
- [기존 Mock 결과](../artifacts/results.png)
- [위험 신호 경고](../artifacts/red-flag.png)

작업 중 발견된 로딩 상태 오판과 기존 재시도 테스트의 준비 시점 문제는 수정 후 위 최종 검사에서 통과했습니다. Three ESM import로 테스트 실행 시 발생하던 CJS 경고도 제거했습니다.

## 검증 범위의 한계

근육/골격/장기는 실제 에셋이 없어 모델의 해부학적 정확성이나 선택 경계를 검증하지 않았습니다. 피부 또한 MakeHuman 기반의 근사 표면 분할입니다. 모바일 검증은 Edge의 viewport/touch emulation이며 실제 iOS Safari, Android GPU, 저사양 단말에서의 성능 측정은 포함하지 않습니다. 임상 검증, 진단 정확도, 실제 질환 데이터 연동은 이번 범위 밖입니다.
