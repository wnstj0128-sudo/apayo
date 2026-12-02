# APAYO v0.4.0 Anatomy assets

Download date: 2026-10-01

## BodyParts3D 3.0 OBJ95 (male)

Author: The Database Center for Life Science (DBCLS). Source: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
License: CC BY-SA 2.1 Japan as explicitly specified in this archived release: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/README_e.html . APAYO male GLB derivatives are distributed under the SAME license. See /models/anatomy/male/LICENSE.txt and embedded glTF asset copyright. We do not assume the current 4.0 CC BY relicensing applies to the archived 3.0 release.
Attribution: **BodyParts3D, Copyright© The Database Center for Life Science licensed by CC Attribution-Share Alike 2.1 Japan**.
The 4.0 OBJ99 source was evaluated but is NOT used in the final viewer: its lung membership included airway structures without lung lobe surfaces. All male layers now come from ONE 3.0 atlas in its common coordinate frame; versions are not mixed.

## Human Reference Atlas, united female v1.10

Authors: Kristen Browne; Heidi Schlehlein. HRA / HuBMAP, 3D reference library: https://humanatlas.io/3d-reference-library
License: CC BY 4.0. Exact source metadata: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/metadata.json
Metadata and graph JSON are pinned alongside the source GLB. 14 muscle objects (eye and rectus femoris), 33 skeletal objects (partial spine/pelvis/sternum), partial organ coverage. No male bones are relabelled as female; L6 variation is retained as supplied.

## Commercial/service use and attribution

The male derivatives retain CC BY-SA 2.1 JP, which allows commercial use with attribution and ShareAlike: https://creativecommons.org/licenses/by-sa/2.1/jp/ . Female CC BY 4.0 permits commercial reuse and redistribution with attribution, license link and modification notice: https://creativecommons.org/licenses/by/4.0/ . Public attribution is linked from APAYO footer and help: /anatomy-attribution.html. No Hum3D or other NC assets are used. Authors do not endorse APAYO.

## Modifications

v0.4 restores nine female structures from existing HRA ancestor nodes: uterus, cervix, left/right ovaries, left/right fallopian tubes, vagina and left/right mammary glands. Cervix is mapped before uterus; vascular meshes remain excluded. All nine IDs retain source geometry, body-region context and selectable identity across all three LODs.
Original objects filtered by system and source metadata, vascular/peripheral nerve structures excluded from organs, hierarchy-to-ID mapping, common coordinate normalization, skin surface segmentation, normals/degenerate cleanup, muted PBR palette, per-object LOD, Meshopt compression. No synthesized internal anatomy.

## Pinned downloads / SHA-256

| File | Bytes | SHA-256 | Source |
|---|---:|---|---|
| hra-female/source.glb | 374505632 | 95f0c3d2f918582608692ca1139e8bdb18c147a16470e9ee9af8b276bd77c422 | https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/assets/3d-vh-f-united.glb |
| hra-female/metadata.json | 8855 | b9f137b1176c31419c68b78ac87f0926f874dad22f56d4dde7df3e2f15bab501 | https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/metadata.json |
| hra-female/graph.json | 80771 | 0f8bbde4cd92676f6c5899d5d69a2bdb2ad386669bc1f374a56cb210d88f5176 | https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/graph.json |
| bodyparts3d-v3/BodyParts3D_3.0_obj_95.zip | 547270545 | 4b4faf3b043f54aa9e5de3cdef584381793434ddb7472855b8d9abebdee002de | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/BodyParts3D_3.0_obj_95.zip |
| bodyparts3d-v3/parts_list_e.txt | 49357 | 824a34ed939a53375037d0d68b88ad2b63b1f0ae15a585632af2a63c2ab2e4af | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/parts_list_e.txt |
| bodyparts3d-v3/composite_parts.txt | 737997 | 17cd3611eb6b46558f983f890273fdb19f93806150ed95f6611acf4b81e90bc2 | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/composite_parts.txt |
| bodyparts3d-v3/conventional_part_of.txt | 140012 | 5eabf78c3b4eb3d483d6b5af22b127f5615d1d22b2caf8dc1af831085704392b | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/conventional_part_of.txt |
| bodyparts3d-v3/README_e.html | 13104 | 0c2913b3c51f2c6b248ac054acfd0b2a72940386199ca95fa9aa848bd69746e0 | https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/README_e.html |
