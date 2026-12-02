import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "APAYO — 어디가 아픈가요?",
  description:
    "아픈 위치와 증상을 입력하고 관련 의료 정보와 진료 안내를 확인하세요. APAYO v0.4.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
