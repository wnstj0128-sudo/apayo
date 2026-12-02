import { ShieldCheck } from "lucide-react";
export function Disclaimer() {
  return (
    <footer className="disclaimer">
      <div>
        <ShieldCheck size={16} />
        <p>
          APAYO는 증상 정리를 돕는 서비스이며, 의료진의 진단을 대신하지
          않습니다.
        </p>
      </div>
      <span>
        APAYO v0.4 <i /> <a href="/anatomy-attribution.html">해부 모델 출처</a>
      </span>
    </footer>
  );
}
