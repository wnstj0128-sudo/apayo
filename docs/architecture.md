# APAYO v0.4 확장 구조

## 표면 선택과 내부 해부학

피부 선택은 `BodyPartId`를 사용합니다. Viewer와 검색/칩은 이를 포함하는 `AnatomyId`를 사용합니다. 좌우는 모델 본인 기준이며, 정면 화면 왼쪽이 본인의 오른쪽입니다. `data/body-regions.ts`가 27개 표면 위치의 단일 레지스트리입니다. `data/anatomyMeshRegistry.ts`는 기존 ID와 `data/generated/anatomy-structures.json`의 실제 구조를 결합합니다. 피부·근육·골격·장기는 서로 다른 실제 GLB를 사용하며, 선택 가능 여부와 성별 지원 범위는 원본 메시 등록 정보로 결정합니다.

예를 들어 `BODY_RIGHT_UPPER_ABDOMEN`은 간·담낭·십이지장·대장·복벽근·늑골의 ID와 관계를 가집니다. **이 관계가 해당 위치 통증의 원인을 확정하지는 않습니다.** 기관별 연결은 차후 해부학/임상 검토 대상입니다.

모든 ID는 사용자에게 보이는 한글 이름과 독립적입니다. 카메라·레이어를 바꿔도 선택은 유지됩니다. 성별 변경 시 해당 모델에서 지원하지 않는 내부 구조 선택은 해제합니다. 데이터 전송 계약에서도 표시명 대신 ID를 사용해야 합니다.

## GLB 교체 계약

1. 모델은 Y-up, 단위 m, 지면 Y=0, 키 약 1.8m, 정면 +Z, 본인의 왼쪽 +X 기준으로 정렬합니다.
2. `scripts/anatomy/` 파이프라인으로 `public/models/anatomy/<gender>/<layer>/`에 `high.<hash>.glb`, `medium.<hash>.glb`, `low.<hash>.glb`를 생성합니다.
3. `public/models/anatomy/anatomy-manifest.json`에 성별/레이어의 `variants`, `status`, 재질 정책 및 출처를 생성합니다. `constants/anatomyModelRegistry.ts`는 이 Manifest를 읽으며, `constants/models.ts`는 레이어 표시명/초기 상태만 관리합니다.
4. 각 mesh의 `name` 또는 glTF `extras.anatomyId`에 등록된 ID를 넣습니다. 기존 `extras.bodyPartId`도 지원합니다. 다른 이름을 가진 모델은 manifest의 `meshMap`으로 변환합니다. 미등록 또는 레이어가 다른 ID는 선택할 수 없습니다.
5. 표면 분할과 `BODY_REGIONS`가 완전히 일치하는지 확인합니다. 모델 교체 시 geometry/normal뿐 아니라 클릭 경계도 검수합니다.

```ts
skin: {
  gender: 'male', layer: 'skin', label: '피부',
  status: 'ready',
  material: 'source', provenance: '공급자/버전/라이선스/검수 기록',
  variants: {
    high: { url: '/models/anatomy/male/skin/high.<hash>.glb' },
    medium: { url: '/models/anatomy/male/skin/medium.<hash>.glb' },
    low: { url: '/models/anatomy/male/skin/low.<hash>.glb' },
  },
  meshMap: { RightDeltoidSurface: 'BODY_RIGHT_SHOULDER' }
}
```

`HumanModel`은 ready 레이어를 `AnatomyAssetLayer`로 렌더링합니다. 내부 레이어를 처음 선택할 때 GLB를 지연 로드하고, 실패하면 동일 Canvas에서 피부로 복구하며 오류와 재시도 버튼을 표시합니다. 내부 구조 선택은 `structureSelections`, 표면은 `session.regions`로 분리합니다. 내부 구조를 표면의 통증 위치로 자동 변환하지 않습니다. 여성 원본은 근육·골격·장기 범위가 부분적이며, 남성 메시를 여성으로 변형해 채우지 않습니다.

현재 파이프라인은 남성 BodyParts3D 3.0 OBJ95와 여성 HRA v1.10을 사용합니다. 성별별 피부에서 계산한 정규화 행렬 하나를 해당 성별의 모든 레이어에 공통 적용합니다. 원본의 이름·FMA 식별자·계층을 보존하여 Registry와 glTF extras를 생성하며, 개별 구조를 합치지 않고 LOD와 Meshopt 압축을 적용합니다.

BodyParts3D의 composite 표에서 누락된 척추뼈와 일부 근육은 같은 공개본의 conventional 분류표에 명시된 구조로 복구합니다. 원본에 없는 구조를 이름만으로 생성하지 않습니다. 이전 v0.2 피부 생성기와 GLB는 회귀 자료로 남아 있으며 현재 Viewer가 참조하는 경로는 새 Manifest에만 있습니다.

이 로더는 정적인 GLB mesh를 대상으로 하며 SkinnedMesh를 오류 처리합니다. 추후 skinned/animated anatomy에는 별도 바인딩이 필요합니다. 선택/fade는 복제한 material만 변경하며 공유 geometry는 캐시에 유지합니다. 현재 모델은 Meshopt 압축을 사용합니다. Draco·KTX2 로더 지원도 유지하지만 원본에 이미지 텍스처가 없어 새 KTX2를 만들지 않습니다. BVH, first-hit raycasting, demand rendering과 해시 파일의 immutable 캐시를 적용합니다. 실측 수치는 `anatomy-performance.md`를 참고합니다.

## 증상 처리와 질환 데이터

```mermaid
flowchart TD
  A[직접 입력·증상 선택] --> B[한국어 규칙·부정/불확실 필터]
  R[표면·내부 구조의 위치 문맥] --> Q[문맥별 문진]
  B --> V[사용자의 해석 수정]
  Q --> V
  V --> F[반영된 증상과 근거]
  F --> D[위험 신호 규칙]
  F --> E[출처가 있는 13개 안내의 조건 매칭]
  D --> J[진료 시점·관련 정보·출처]
  E --> J
```

`clinical-engine.ts`가 현재 화면의 실제 입력을 처리합니다. 정규식 기반 한국어 해석은 범위가 제한되어 있으며 부정·불확실·과거·타인의 증상을 일부 걸러냅니다. 문진의 명시적 부정/모름 답변이 같은 항목의 텍스트 해석을 대체하며 비활성 문맥의 이전 답변은 무시합니다. 자동 해석을 사용자가 해제할 수 있습니다. 인식하지 못한 표현과 정보 부족은 명시하고 정상 판정으로 바꾸지 않습니다.

`data/clinical-guides.ts`의 위치·증상 조건을 만족하면 관련 정보와 표시 이유를 제공합니다. 순서는 질병 확률이나 순위가 아닙니다. `structureIds`의 `bodyRegions`는 문진 문맥만 제공하고 `session.regions`의 사용자 선택을 변경하지 않습니다.

직접 입력, 문진, 체크리스트를 함께 위험 신호 평가에 사용합니다. 응급이면 질환 카드를 숨기고 119/응급실 안내를 우선합니다. 임신 가능성이 불명확한 복부·골반 증상은 가능성을 배제하지 않습니다. 자동 해석과 진료 시점 규칙은 임상 검증 전이며 공개 전 의료 검토가 필요합니다.

계산은 브라우저에서 수행하며 외부 AI/API나 저장을 연결하지 않았습니다. `mock-engine.ts`와 `ClinicalPipeline`은 과거 테스트 및 향후 경계 자료로 남아 있으며 현재 결과 화면에서 호출하지 않습니다. NHS 출처와 확인 날짜를 안내 데이터와 결과에 표시합니다.

## 유지되는 안전/UX 경계

- 위험 신호 확인은 결과로 이동하기 전 필수입니다. 하나 이상의 증상 또는 `해당하지 않아요`를 명시적으로 선택해야 합니다.
- `해당하지 않아요`는 위험 항목 체크와 동시에 선택할 수 없습니다. 심한 통증 문진 응답은 이 체크와 별개로 경고를 유지합니다.
- 경고는 확인 화면에서 즉시 표시하며, 결과 카드보다 위에 배치합니다.
- 불충분한 입력·안내 데이터는 정상/안전 판정으로 표시하지 않습니다.
- 공개 의료 정보 출처와 임상 검증 전 상태를 표시하며 확정 진단을 제시하지 않습니다.
- Canvas를 조작하기 어려운 사용자에게 검색/목록 선택 경로를 제공합니다.
- 일반 DOM UI와 R3F renderer 사이에 HTML portal을 만들지 않고 로딩 표시를 Canvas 밖에 둡니다.
- WebGL context 또는 GLB 로드 실패는 error boundary로 격리하고 검색을 계속 사용할 수 있게 합니다.

## 후속 단계

1. 여성 전신 근육·골격 등 원본 미지원 범위의 추가 에셋 확보와 해부학 검토
2. 문진 스키마와 위험 신호 규칙의 의료 검토 및 버전 관리
3. 출처/라이선스가 검증된 지식 그래프와 별도 매칭 엔진
4. FastAPI API, PostgreSQL, Redis, 인증/동의/보존 정책
5. 실제 기기에서 WebGL 성능과 접근성 검증, 대형 에셋 cache/GPU 예산과 거리 기반 LOD 검토
