# 골격 에셋 연결 대기

실제 골격 GLB가 없는 개발용 Placeholder입니다. 예정 위치는 `male/{high,medium,low}.glb`, `female/{high,medium,low}.glb`입니다.

두개골, 경추/흉추/요추, 흉곽, 흉골, 골반, 좌우 쇄골·견갑골·상완골·요골·척골·대퇴골·슬개골·경골·비골의 실제 구분 가능한 mesh가 필요합니다. 손/발 뼈는 추후 확장합니다. 자연스러운 ivory/bone 원본 PBR 재질을 보존할 수 있으며 피부의 X-ray 대체 모델을 사용하지 않습니다.

`data/anatomyMeshRegistry.ts`의 `BONE_*` ID를 연결하고 프로젝트 README의 좌표/라이선스/검수/registry 등록 절차를 따릅니다. 실제 모델 검증 전에는 ready로 설정하지 않습니다.
