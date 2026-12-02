# 근육 에셋 연결 대기

이 폴더에는 실제 해부학 GLB가 없습니다. 남성/여성의 검증된 정적 근육 모델이 필요합니다.

예정 위치: `male/{high,medium,low}.glb`, `female/{high,medium,low}.glb`.

대흉근, 삼각근, 승모근, 광배근, 복직근, 외복사근, 이두근, 삼두근, 전완근군, 대퇴사두근, 햄스트링, 둔근, 비복근, 전경골근의 좌우 ID가 등록되어 있습니다. 주요 근육을 실제로 구분한 mesh가 필요하며 피부를 빨갛게 칠한 파일을 등록하지 않습니다.

`data/anatomyMeshRegistry.ts`의 `MUSCLE_*`와 mesh 이름 또는 `extras.anatomyId`를 연결합니다. 다른 공급자 이름은 `meshMap`으로 매핑합니다. 라이선스/출처와 좌우/표면 정합/해부학 검수를 확인한 후 `constants/anatomyModelRegistry.ts`를 ready로 전환합니다. 프로젝트 README의 새 모델 추가 절차를 따릅니다.
