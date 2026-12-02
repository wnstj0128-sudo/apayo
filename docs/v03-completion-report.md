# APAYO v0.3 Anatomy Production Build 완료

2026-10-05 재개 및 검증 완료. 기존 v0.2 프로젝트에서 이어서 작업했다. 현재 선택 가능한 네 레이어는 모두 **실제 Asset**이며 **Placeholder는 0개**다. 원본의 부분 지원 범위까지 전신 Atlas가 완성되었다는 의미는 아니다.

실행 주소: http://127.0.0.1:3000

1. **사용한 Anatomy Asset**: 남성 DBCLS BodyParts3D 3.0 OBJ95, 여성 Human Reference Atlas united female v1.10.

2. **Asset 출처**: [BodyParts3D 공식 공개본](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/), [HRA 공식 Reference Library](https://humanatlas.io/3d-reference-library). 다운로드 URL·일자·저작자·SHA-256은 [출처 기록](anatomy-assets.md)과 `scripts/anatomy/sources.json`에 고정했다.

3. **License**: 남성 CC BY-SA 2.1 Japan, 여성 CC BY 4.0. 남성 파생 GLB에는 동일 라이선스를 유지한다. 원본 저작자 표시와 변경 고지는 GLB metadata, 라이선스 파일, `/anatomy-attribution.html`에 포함했다. Hum3D/NC 모델은 사용하지 않았다.

4. **남성 Model 상태**: 네 레이어를 BodyParts3D 3.0의 공통 좌표계로 구축했다. 중단 원인이던 L4 누락을 포함하여 척추뼈 16개, 복직근·전완 근육 6개를 원본 분류 정보에서 복구했다. 모델을 임의 생성하지 않았다.

5. **여성 Model 상태**: 실제 HRA 소스를 사용한다. 피부는 전신, 근육은 안구 주변·대퇴직근 14개 메시, 골격은 척추·골반 일부·흉골 33개 메시다. 내부 장기도 원본 지원 범위만 제공한다. 남성 메시를 여성으로 변형하지 않았다.

6. **Skin 상태**: 성별별 실제 전신 표면, 각각 27개 표면 선택 구역. 내부 해부 구조 선택과 독립적이다.

7. **Muscle 상태**: 남성 429개, 여성 14개 실제 메시. 남성 삼각근 세 부분, 복직근 등 개별 구조를 검색·선택하며, 원래 근육 색을 유지하는 강조를 사용한다.

8. **Skeleton 상태**: 남성 209개, 여성 33개 실제 메시. C1-C7, T1-T12, L1-L5가 두 성별과 세 LOD에 모두 존재하는 것을 검증했다. 여성 L6는 원본 식별자를 그대로 유지했다. 여성 전신 팔다리뼈는 미지원이다.

9. **Organ 상태**: 남성 108개 메시/24개 구조 ID, 여성 442개 메시/24개 구조 ID. 폐 실질과 내부 장기를 표시하며 전신 혈관·말초신경은 제외했다. 소화관은 원본의 분리 범위를 유지한다. 원본에 없는 갑상샘 등을 생성하지 않았다.

10. **총 Anatomy Mesh 수**: 성별·레이어를 한 번씩 계산하면 1,289개(남성 773, 여성 516). 피부의 54개 구역 메시를 제외한 내부 레이어는 1,235개다. 세 LOD에 동일 구조를 반복 저장한 것은 중복 집계하지 않았다.

11. **총 Selectable Structure 수**: 성별 공유 ID를 중복 제거한 내부 해부 구조 686개 + 표면 위치 27개 = 713개.

12. **Registry Structure 수**: 총 756개. 위 713개와 선택 불가능한 기존 ID/탐색용 상위 그룹 43개를 포함한다.

13. **Raw Asset Size**: 현재 소스 목록에 고정된 원본·metadata 합계 922,806,273 bytes(880.06 MiB). 남성 ZIP 압축 해제 공간과 이전 평가본 캐시는 별도다.

14. **Web HIGH Size**: 남성 25.87 MiB + 여성 8.32 MiB = 34.19 MiB. 네 레이어를 한 번에 받는 크기가 아니라 Manifest의 해당 화질 전체 합계다.

15. **Web MEDIUM Size**: 남성 11.17 MiB + 여성 4.31 MiB = 15.48 MiB.

16. **Web LOW Size**: 남성 5.63 MiB + 여성 2.22 MiB = 7.85 MiB.

17. **Triangle Reduction**: 선택된 원본 총 26,281,922개 삼각형에서 HIGH 7,625,972개(71.0% 감소), MEDIUM 3,025,950개(88.5%), LOW 1,236,403개(95.3%). 이는 성별·레이어 합계다. 개별 메시를 유지하면서 단순화했고, 피부 선택 경계를 잠갔다. 남성 근육 HIGH는 1,674,514개로 시작 목표 1.5M을 일부 초과한다.

18. **Texture Optimization**: 현재 원본에는 이미지 텍스처가 없어 불필요한 KTX2를 생성하지 않았다. 무광 PBR 재질과 조직별 색상을 사용하며, KTX2 loader 호환성은 유지한다.

19. **Compression 방식**: GLB + `EXT_meshopt_compression`, 위치 16비트/법선 10비트 양자화. 기존 Draco loader 지원도 유지한다. 배포 파일을 재디코딩하여 좌표·법선과 ID를 검증했다.

20. **Desktop FPS**: Intel Arc 130V GPU, headless Edge, HIGH, 지속 드래그 측정에서 네 레이어 모두 60.0 FPS. 레이어별 JS heap 약 53.9-174.3 MiB, draw calls 27/429/209/108. GPU 전체 메모리 측정은 아니다.

21. **Mobile FPS**: 같은 PC의 390×844 모바일 viewport, LOW에서 네 레이어 모두 60.0 FPS. 실제 휴대전화 성능·발열 검증은 미완료다.

22. **Layer별 Load Time**: 데스크톱 피부/근육/골격/장기 4.305/3.534/4.118/2.998초, 모바일 viewport 1.969/0.704/0.605/0.534초. 로컬 Production 서버, 첫 페이지 캐시가 없는 조건이다. 데스크톱 HIGH는 1-2초 표시 목표를 초과한다. [성능 보고서](anatomy-performance.md)에 FCP·준비 시간·raycast 및 원시 계측을 기록했다.

23. **Lazy Loading**: 첫 접속은 피부만 요청하고 다른 레이어는 선택 시 로드한다. GLTF cache와 해시 URL의 immutable cache를 사용한다. 단일 레이어가 9 MiB 미만이어서 추가 신체 구역 chunk와 idle preload는 적용하지 않았다.

24. **BVH**: `three-mesh-bvh`, first-hit raycast, frustum culling, demand rendering 적용. raycast p95는 이번 측정에서 데스크톱 0.2-0.4ms, 모바일 viewport 0.2-0.5ms.

25. **변경된 주요 파일**: 이번 재개에서는 `scripts/anatomy/mapping.mjs`, `scripts/anatomy/report.mjs`, `tests/anatomy.test.ts`, `tests/e2e/anatomy.spec.ts`, 생성 Registry/Manifest/GLB, README와 architecture/성능/원본 분석 문서를 갱신했다. 이전 v0.3에서 추가한 Viewer·레이어 전환·오류 복구·검색·선택 기능을 유지했다.

26. **Script**: `scripts/anatomy/fetch.py`, `inventory.py`, `mapping.mjs`, `geometry.mjs`, `build.mjs`, `report.mjs`, `pipeline.mjs`, `measure.mjs`. 전체 원본 확보·가공은 `npm.cmd run anatomy:build`; 이번 재개에서는 검증된 로컬 원본으로 모델 build와 report를 다시 실행했다.

27. **Test 결과**: TypeScript 통과, ESLint 통과, 단위 테스트 20/20, 브라우저 E2E 13/13. 기존 증상·문진·위험 신호·Mock 결과, WebGL picking, 레이어/성별/LOD, 모바일 터치, 로드 실패 복구, WebGL 미지원 대체 검색을 포함한다. [검증 기록과 로그](v03-validation.md).

28. **Production Build**: Next.js 16.3.6 / Turbopack 빌드와 정적 페이지 생성 성공. `npm.cmd run start -- --port 3000`으로 실행했으며 HTTP 200을 확인했다.

29. **Desktop Screenshot**: 최신 Production 모델의 [피부](../artifacts/v03-desktop-skin.png), [근육](../artifacts/v03-desktop-muscle.png), [골격](../artifacts/v03-desktop-skeleton.png), [장기](../artifacts/v03-desktop-organs.png).

30. **Mobile Screenshot**: [피부](../artifacts/v03-mobile-viewport-skin.png), [근육](../artifacts/v03-mobile-viewport-muscle.png), [골격](../artifacts/v03-mobile-viewport-skeleton.png), [장기](../artifacts/v03-mobile-viewport-organs.png), [여성 장기](../artifacts/v03-mobile-female-organs.png).

실제 질병 데이터, HPO/Orphanet/ICD 연동과 진단·질병 매칭 알고리즘은 이번 작업에 추가하지 않았다. 여성 모델의 미지원 범위, 데스크톱 HIGH 첫 로딩 시간과 실제 휴대전화 성능은 남은 제한 사항이다.
