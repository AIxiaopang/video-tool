import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "短视频创作工具",
  description: "AI 驱动的短视频选题、拆解、改写一站式创作平台",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className={`${geist.className} bg-[#0f0f13] text-white min-h-screen`}>
        <Toaster position="top-center" toastOptions={{ style: { background: "#1e1e2e", color: "#fff", border: "1px solid #333" } }} />
        {/* 顶部导航 */}
        <header className="border-b border-white/10 bg-[#0f0f13]/80 backdrop-blur sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🎬</span>
              <span className="font-bold text-lg tracking-tight">短视频创作工具</span>
            </div>
            <span className="text-xs text-white/30 bg-white/5 px-3 py-1 rounded-full">AI Powered · DeepSeek V3</span>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
        <footer className="border-t border-white/10 mt-20">
          <div className="max-w-5xl mx-auto px-6 py-5 text-center text-xs text-white/20">
            短视频创作工具 · 仅供内部使用
          </div>
        </footer>
      </body>
    </html>
  );
}
