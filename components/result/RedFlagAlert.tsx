import { TriangleAlert } from "lucide-react";
import type { CareUrgency } from "@/types/clinical";
export function RedFlagAlert({
  flags,
  urgency = "emergency",
}: {
  flags: string[];
  urgency?: CareUrgency;
}) {
  return (
    <div className="red-flag-alert" role="alert" aria-label="위험 신호 경고">
      <TriangleAlert size={23} />
      <div>
        <h2>
          {urgency === "emergency"
            ? "결과를 기다리지 말고 응급 평가를 받으세요."
            : "오늘 의료기관에서 확인할 증상이 있습니다."}
        </h2>
        <p>{flags.join(" · ")}</p>
        <p>
          응급 증상이 있다면 결과 확인을 기다리지 말고 <a href="tel:119">119</a>{" "}
          또는 가까운 응급실에 도움을 요청하세요.
        </p>
      </div>
    </div>
  );
}
