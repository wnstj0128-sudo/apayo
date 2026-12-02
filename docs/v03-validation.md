# APAYO v0.3 검증 기록

재개일: 2026-10-05 (Asia/Seoul)

## 중단 지점과 수정

이전 실행은 사용량 제한으로 중단되었으며, 마지막 E2E는 남성 골격에서 `L4` 검색 결과를 찾지 못했다. 실제 원본 OBJ에는 L4가 있었지만 `composite_parts.txt`에서 해당 척추의 계통 소속이 누락되어 가져오기 대상에서 빠졌다.

같은 공개본의 `conventional_part_of.txt`에서 FMA9914(척추뼈), FMA9628(복직근), FMA38506(자쪽손목폄근)의 명시적인 하위 구조를 읽도록 수정했다. 원본 척추뼈 16개와 근육 6개를 복구했고, 모델을 다시 생성했다. 모델에 없는 구조를 새로 만들거나 테스트의 L4 요구를 제거하지 않았다.

## 현재 검증 상태

- 모델 생성: 완료. 2개 성별 × 4개 레이어 × 3개 LOD, 총 24개 Manifest 참조 GLB를 생성하고 디코딩 검증했다.
- 타입 검사: 통과. Production build 내부 TypeScript 검사도 통과했다.
- ESLint: 통과.
- 단위 테스트: 20개 통과. 척추 전체 C1-C7/T1-T12/L1-L5와 복구된 근육의 성별·LOD 검색/메시 회귀 검증을 포함한다.
- Production build: 통과. Next.js 16.3.6 / Turbopack.
- 브라우저 E2E: 13개 모두 통과, 2.8분. 중단됐던 L4 검색/선택, 실제 WebGL picking, 레이어/성별/LOD 전환, 실패 복구, 모바일 터치, 문진/위험 신호/Mock 결과를 포함한다.
- 최종 모델 성능 측정 및 스크린샷: 완료. 2026-10-05 14:49 KST, Production 서버와 Intel Arc 130V GPU를 사용하는 headless Edge. 측정 중 page error 0개.
- 화면 검수: 데스크톱 피부·근육·골격·장기와 모바일 viewport 캡처 확인. 실제 소스 메시가 표시되고 UI 가로 넘침 없음.

실행 주소: http://127.0.0.1:3000 (`npm.cmd run start -- --port 3000`)

## 로그

- `artifacts/unit-v0.3.log`
- `artifacts/typecheck-v0.3.log`
- `artifacts/lint-v0.3.log`
- `artifacts/build-v0.3.log`
- `artifacts/e2e-v0.3.log`
- `artifacts/performance-v0.3.log`

## 실측

| 조건                | 피부 준비 | 근육 준비 | 골격 준비 | 장기 준비 | 드래그 FPS |
| ------------------- | --------: | --------: | --------: | --------: | ---------: |
| 데스크톱 HIGH       |   4.305초 |   3.534초 |   4.118초 |   2.998초 |       60.0 |
| 모바일 viewport LOW |   1.969초 |   0.704초 |   0.605초 |   0.534초 |       60.0 |

피부 시간은 첫 페이지 진입부터 모델 준비까지다. 데스크톱 HIGH는 이번 실측에서 레이어 표시 목표 1-2초를 초과했다. 모바일 수치는 동일 PC의 좁은 viewport 측정이며 실제 휴대전화의 FPS·발열·GPU 메모리를 검증한 결과는 아니다. 상세 리소스 타이밍, draw calls, 삼각형 수, JS heap, raycast는 `anatomy-performance.json` 및 `anatomy-performance.md`에 기록했다.

## 범위

현재 선택 가능한 레이어는 모두 실제 소스 메시를 사용한다. 여성 전신 근육·전신 골격이 완성된 것은 아니며 원본의 부분 지원 범위를 유지한다. 실제 질병 데이터, HPO, 진단/질병 매칭 알고리즘은 이번 변경에 포함하지 않는다.
