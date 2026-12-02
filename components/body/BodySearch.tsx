"use client";
import { useState } from "react";
import { Search, Plus, Check, ChevronDown } from "lucide-react";
import { searchRegions } from "@/data/body-regions";
import { searchAnatomy, anatomyPath } from "@/data/anatomyMeshRegistry";
import { ANATOMY_MODEL_REGISTRY } from "@/constants/anatomyModelRegistry";
import type { AnatomyId, Gender, LayerId } from "@/types/anatomy";
export function BodySearch({
  selected,
  onToggle,
  layer,
  gender,
}: {
  selected: AnatomyId[];
  onToggle: (id: AnatomyId) => void;
  layer: LayerId;
  gender: Gender;
}) {
  const [query, setQuery] = useState(""),
    [expanded, setExpanded] = useState(false);
  const results =
    layer === "skin"
      ? searchRegions(query)
      : searchAnatomy(query, layer, gender).map((s) => ({
          id: s.id,
          label: s.displayNameKo,
        }));
  const available = ANATOMY_MODEL_REGISTRY[gender][layer].status === "ready";
  return (
    <section className="body-search">
      <div className="section-heading">
        <h3>부위 검색</h3>
      </div>
      <div className="search-field">
        <Search size={16} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            layer === "skin"
              ? "어깨, 오른쪽 하복부"
              : layer === "muscle"
                ? "삼각근, 대흉근"
                : layer === "skeleton"
                  ? "쇄골, 대퇴골"
                  : gender === "female"
                    ? "자궁, 난소, 유방, 심장"
                    : "위, 간, 심장"
          }
          aria-label="신체 부위 검색"
        />
      </div>
      <button
        className="text-button browse-button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        부위 목록에서 선택
        <ChevronDown size={14} className={expanded ? "rotated" : ""} />
      </button>
      {(query || expanded) && (
        <div className="search-results" aria-label="부위 검색 결과">
          {results.length ? (
            results.map((region) => (
              <button
                key={region.id}
                onClick={() => onToggle(region.id)}
                aria-pressed={selected.includes(region.id)}
                disabled={!available}
                title={
                  !available
                    ? "모델 등록 전에는 선택할 수 없습니다"
                    : anatomyPath(region.id).join(" › ")
                }
              >
                <span>
                  {region.label}
                  {layer !== "skin" && (
                    <small className="anatomy-path">
                      {anatomyPath(region.id).slice(0, -1).join(" › ")}
                    </small>
                  )}
                </span>
                {!available ? (
                  <small>모델 미등록</small>
                ) : selected.includes(region.id) ? (
                  <Check size={15} />
                ) : (
                  <Plus size={15} />
                )}
              </button>
            ))
          ) : (
            <p className="empty-search">일치하는 부위가 없습니다.</p>
          )}
        </div>
      )}
      {!available && (query || expanded) && (
        <p className="layer-footnote">
          연결 예정인 구조 목록입니다. 실제 모델은 아직 없습니다.
        </p>
      )}
    </section>
  );
}
