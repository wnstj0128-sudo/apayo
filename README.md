# APAYO v0.4 — 여성 해부학과 입력 기반 증상 안내

실제 해부 GLB에서 부위를 선택하고, 직접 입력과 추가 문진에 따라 관련 의료 정보·진료과·진료 시점을 안내하는 앱입니다. 여성 피부와 자궁·자궁경부·좌우 난소·좌우 난관·질·좌우 유방을 지원합니다. 고정 예시 결과를 13개 공개 의료 정보에 연결하는 규칙 기반 안내로 교체했습니다. 확정 진단이나 질병 확률을 제공하지 않으며 자동 해석과 규칙은 임상 검증 전입니다.

## 실행

Windows / Node.js 24 / Python 3 환경에서 검증합니다. 배포 GLB는 이미 포함되어 있으므로 일반 실행 시 원본 다운로드가 필요 없습니다.

```powershell
# Run from the repository root
npm.cmd ci
npm.cmd run dev
```

기본 주소는 http://127.0.0.1:3000 입니다. 포트 충돌 시 `npm.cmd run dev -- --port 3003`으로 실행합니다.

```powershell
npm.cmd run build
npm.cmd run start -- --port 3004
```

## 실제 Asset / 지원 범위

| 성별 | 피부                       | 근육                         | 골격                          | 장기                          |
| ---- | -------------------------- | ---------------------------- | ----------------------------- | ----------------------------- |
| 남성 | BodyParts3D 3.0 OBJ95 표면 | 같은 원본의 주요 전신 근육   | 같은 원본의 개별 뼈           | 같은 원본의 실제 내부 장기    |
| 여성 | HRA female v1.10 표면      | 안구 주변·대퇴직근 14개 메시 | 척추·골반 일부·흉골 33개 메시 | HRA 원본에 존재하는 내부 장기 |

네 레이어 모두 실제 해부 메시입니다. 현재 선택 가능한 레이어에 Placeholder를 사용하지 않습니다. 여성은 전신 근육·전신 골격을 제공하지 않으며, 남성 메시를 여성으로 변형하지 않았습니다. 실제 원본의 한계를 완성된 전신 Atlas라고 주장하지 않습니다.

남성은 더 정밀한 OBJ95 공개본으로 교체했습니다. 먼저 평가한 4.0 OBJ99의 폐 분류에는 기관지 가지가 포함되어 폐 전체를 나타내지 않았기 때문입니다. 서로 다른 버전의 위치를 섞지 않도록 남성 네 레이어 모두 하나의 3.0 좌표계를 사용합니다. 원본도 이미 연구기관에서 단순화한 공개본이며 원시 스캔 자체는 아닙니다.

3.0의 composite 분류표에서 빠진 척추뼈 16개와 근육 6개는 같은 공개본의 conventional 분류표를 통해 복구했습니다. 실제 OBJ를 사용하며 C1-C7, T1-T12, L1-L5와 복직근 등을 모든 LOD에서 유지합니다. 현재 남성 모델은 근육 429개 메시, 골격 209개 메시이며, 전체 선택 가능 ID는 표면 위치 27개를 포함해 722개입니다.

남성 대장은 원본상 하나의 colon 메시여서 임의로 상행·횡행·하행결장으로 절단하지 않습니다. 소장은 십이지장·공장·회장, 충수·직장과 구별됩니다. 여성 대장 세부 구역은 제공되는 실제 구조를 유지합니다. 갑상샘 등 원본에 없는 구조는 생성하지 않습니다. 여성 원본에는 위·공장 등 일부 장기가 없습니다. 전체 ID별 지원 목록은 [원본 분석](docs/anatomy-source-analysis.md)을 확인하세요.

## 라이선스

- 남성: DBCLS BodyParts3D 3.0, **CC BY-SA 2.1 Japan**. 수정된 남성 GLB도 동일 라이선스로 배포합니다. [남성 모델 라이선스](public/models/anatomy/male/LICENSE.txt).
- 여성: Human Reference Atlas, Kristen Browne·Heidi Schlehlein, **CC BY 4.0**.
- 상업적 사용은 가능하며 각 라이선스의 저작자 표시·수정 고지·동일조건 변경허락 의무를 유지해야 합니다. Hum3D 또는 NC 모델은 사용하지 않았습니다.
- [출처·다운로드·SHA256·변경 사항](docs/anatomy-assets.md). 사용자 화면 하단과 이용 안내에서 [공개 Attribution](public/anatomy-attribution.html)에 접근할 수 있습니다.
- v0.1 MakeHuman 회귀 테스트용 원본과 기존 라이선스는 유지합니다. 현재 Viewer는 새 Manifest의 GLB만 사용합니다.

## Asset 파이프라인

```powershell
npm.cmd run anatomy:build
```

첫 빌드에는 약 880 MiB의 고정밀 원본과 메타데이터 다운로드, 원본 OBJ 약 1.83 GiB 압축 해제 공간이 필요합니다. 충분한 RAM/디스크와 Python 3, Node.js가 필요합니다. 외부 네트워크가 차단된 환경에서는 다운로드 권한이 필요합니다. 이후 원본 SHA256을 확인하고 캐시를 재사용합니다.

1. `fetch.py`: 공식 URL, SHA256, 안전한 ZIP 경로 확인 및 원본 분리.
2. `inventory.py`: 원본 OBJ/GLB 개수·삼각형·이름·계층 분석.
3. `mapping.mjs`: 실제 구조 분류, 안정 ID, 이름·한글·영문·성별·계통 매핑. 장기에서 전신 혈관과 말초신경 제외.
4. `geometry.mjs`: 원본 좌표→Y-up/정면+Z/발 Y=0/키 1.8m, 중복·퇴화 삼각형 정리, 법선 계산, 27개 표면 구역 분할.
5. `build.mjs`: 개별 메시를 합치지 않고 부위별 LOD, Meshopt 압축, content hash 파일명, 디코딩 재검증, Manifest와 Registry 생성.
6. `report.mjs`: 배포 파일·ID 검증, 크기/삼각형/라이선스 분석 문서 생성.

원본: `assets/anatomy-raw/` (Git 제외). 배포본: `public/models/anatomy/{male|female}/{skin|muscle|skeleton|organs}/{high|medium|low}.{hash}.glb`. 중앙 경로는 `public/models/anatomy/anatomy-manifest.json`에만 정의됩니다. `constants/anatomyModelRegistry.ts`가 이를 읽습니다.

피부 경계는 LOD에서 유지합니다. 원본에 이미지 텍스처가 없으므로 KTX2를 억지로 생성하지 않았습니다. 재질은 무광 PBR, 금속성 0, 절제된 조직 색입니다. Loader는 기존 Draco 및 KTX2 지원도 유지합니다. 모든 모델을 하나의 GLB로 묶지 않고 성별·레이어·LOD별로 분리합니다.

## 선택 데이터와 Registry

`BODY_*`는 사용자가 느끼는 표면 위치입니다. `MUSCLE_*`, `BONE_*`, `ORGAN_*`는 사용자가 직접 고른 해부 구조입니다. 하복부를 선택해도 충수를 자동 선택하지 않습니다. 문진은 표면 위치와 선택한 내부 구조의 위치 관계를 참고합니다. 내부 구조 선택만으로 질환이나 증상을 만들지 않습니다.

`data/generated/anatomy-structures.json`에는 실제 구조의 `id`, `meshName`, `meshAliases`, `displayNameKo/En`, `layer`, `system`, `parentId`, `side`, `bodyRegions`, `gender`, `selectable`, `defaultVisible`, `source`, `centers`가 들어 있습니다. `data/anatomyMeshRegistry.ts`가 기존 ID와 탐색용 상위 그룹을 결합합니다. 비연결 과거 ID와 상위 그룹은 선택 불가이며 제거하지 않습니다.

예: `MUSCLE_DELTOID_ANTERIOR_RIGHT`, `BONE_L4`, `ORGAN_APPENDIX`. 원본 OBJ명/GLB node 이름은 `meshAliases`와 glTF extras에 보존합니다. 일부 복합 장기는 여러 원본 메시가 하나의 장기 ID를 공유합니다. 따라서 메시 수와 선택 가능한 구조 수는 다릅니다. 한글 번역이 없는 세부 구조는 원본 영문 이름을 표시합니다. `bodyRegions`는 탐색용 위치 관계이며 검증된 질병 매핑이 아닙니다.

새 모델은 라이선스와 공통 좌표를 검증한 뒤 `sources.json`과 매핑 어댑터에 추가하고 빌드합니다. 출처 없는 이름을 유사한 해부 ID로 추측하지 마세요. `vascular/nervous/lymphatic` 확장 타입만 준비했으며 사용자 레이어로 제공하지 않습니다.

## Viewer와 성능

- 첫 접속 시 피부만 로드, 다른 레이어는 선택할 때 lazy load. Suspense/진행 표시와 280ms fade 사용.
- 내부 모델 실패 시 동일 Canvas에서 피부로 복구하며 재시도할 수 있습니다.
- three-mesh-bvh / firstHitOnly, frustum culling, demand rendering. 선택 시 원래 조직색을 유지하고 약한 emissive 강조를 사용합니다.
- 데스크톱 HIGH, 태블릿 MEDIUM, 모바일·저메모리·데이터 절약 LOW. 사용자가 품질을 바꿀 수 있습니다.
- 해시 파일은 immutable 캐시, GLTF 캐시는 재방문 레이어를 재사용. LOD 전환은 메시 이름과 ID를 보존합니다.
- `?anatomyDebug=true`: 선택 ID/메시/계통/LOD/파일/삼각형/draw calls/FPS. 일반 화면에는 노출하지 않습니다.
- [v0.3 당시 실측 결과](docs/anatomy-performance.md), [원시 계측 JSON](docs/anatomy-performance.json). 모바일 viewport 결과는 실제 휴대전화 성능 보장이 아닙니다. JS heap은 GPU 메모리가 아닙니다.

```powershell
$env:APAYO_TEST_URL='http://127.0.0.1:3004'
node scripts/anatomy/measure.mjs
```

## 검증

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
$env:APAYO_TEST_URL='http://127.0.0.1:3004'
npm.cmd run test:e2e
npm.cmd run build
```

Edge가 설치된 Windows에서 E2E를 실행합니다. 기존 임상 도메인 9개 테스트를 유지하며 추가 Anatomy 단위 테스트, 실제 WebGL picking, 레이어·성별·LOD, 실패 복구, 모바일 터치/overflow를 검증합니다. 최신 변경과 검증 결과는 [v0.4 검증 기록](docs/v04-validation.md)에 기록합니다.

2026-10-05 재개 후 TypeScript, ESLint, 단위 테스트 20개, 브라우저 E2E 13개, Production build가 모두 통과했습니다. [v0.3 완료 보고서](docs/v03-completion-report.md)에 에셋 지원 범위, 용량, 실측 성능, 캡처와 남은 제한 사항을 정리했습니다.

스크린샷: `artifacts/v03-desktop-skin.png`, `artifacts/v03-desktop-muscle.png`, `artifacts/v03-desktop-skeleton.png`, `artifacts/v03-desktop-organs.png`, `artifacts/v03-mobile-viewport-skin.png`, `artifacts/v03-mobile-viewport-organs.png`.

v0.4는 NHS 공개 의료 정보를 출처로 표시하며, 부정·불확실 표현을 일부 구분하고 해석된 증상을 사용자가 수정할 수 있습니다. 여성 관련 문진, 임신 가능성, 입력/문진/체크리스트 위험 신호를 포함합니다. HPO/Orphanet/ICD 연동, 외부 AI/API, 계정·저장·전송은 구현하지 않았습니다. 여성 전신 근육·골격은 여전히 원본의 일부 범위만 제공합니다.

## v0.4 증상 안내 흐름

2026-10-13: 여성 레이어 전환 시 남는 로딩 표시, 부위 확대 상태, 모델 화면 맞춤을 수정했습니다. [여성 모델 표시 수정 기록](docs/female-viewer-fix.md).

부위 선택 → 직접 입력·증상 선택 → 문맥별 추가 문진과 자동 해석 확인 → 위험 신호 확인 → 반영된 증상·관련 정보·출처·진료 안내입니다. 생리통, 반복 생리통/자궁내막증 정보, 골반 통증, 임신 관련 복통, 유방 통증, 요로감염 등 13개 안내를 지원합니다. 위험 신호는 입력 단계에서도 표시하고 응급 결과에서는 도움 요청을 우선합니다.

`data/clinical-guides.ts`는 출처·문진·안내 데이터, `features/disease-matching/clinical-engine.ts`는 해석·문진·매칭·위험 신호 규칙입니다. `mock-engine.ts`는 과거 회귀 자료로만 남아 있고 현재 결과 화면에서는 호출하지 않습니다. 서비스 공개 전 의료진의 내용·규칙 검토와 독립적인 임상 검증이 필요합니다.
