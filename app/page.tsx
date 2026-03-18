"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import ReactMarkdown from "react-markdown";

type TabMode = "analyze" | "rewrite" | "topics";

interface AnalysisResult {
  hook: string;
  structure: string;
  highlights: string;
  emotion: string;
  template: string;
}

interface RewriteResult {
  rewritten: string;
  review: string;
  score: number;
}

export default function Home() {
  const [tab, setTab] = useState<TabMode>("analyze");

  // 拆解功能状态
  const [analyzeText, setAnalyzeText] = useState("");
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analyzeResult, setAnalyzeResult] = useState<AnalysisResult | null>(null);

  // 改文功能状态
  const [originalText, setOriginalText] = useState("");
  const [rewriteRequirement, setRewriteRequirement] = useState("");
  const [rewriteLoading, setRewriteLoading] = useState(false);
  const [rewriteResult, setRewriteResult] = useState<{
    structure?: string;
    hookAnalysis?: {
      original?: string;
      options?: { type: string; hook: string; reason: string }[];
      selected?: string;
    };
    rewritten?: string;
    review?: string;
    suggestions?: string[];
    score?: number;
  } | null>(null);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // 选题功能状态
  const [topicIndustry, setTopicIndustry] = useState("");
  const [topicForm, setTopicForm] = useState("");
  const [topicRequirement, setTopicRequirement] = useState("");
  const [topicLoading, setTopicLoading] = useState(false);
  const [douyinTopics, setDouyinTopics] = useState<{ title: string; heat: number }[]>([]);
  const [weixinTopics, setWeixinTopics] = useState<{ title: string; heat: number }[]>([]);
  const [recommendedTopics, setRecommendedTopics] = useState<string[]>([]);

  // 拆解
  const handleAnalyze = async () => {
    if (!analyzeText.trim()) return toast.error("请输入视频文案或字幕");
    setAnalyzeLoading(true);
    setAnalyzeResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        body: JSON.stringify({ text: analyzeText }),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "分析失败");
      setAnalyzeResult(data.result);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "分析失败，请重试");
    } finally {
      setAnalyzeLoading(false);
    }
  };

  // 改文
  const handleRewrite = async () => {
    if (!originalText.trim()) return toast.error("请输入原始文案");
    if (!rewriteRequirement.trim()) return toast.error("请输入改写需求");
    setRewriteLoading(true);
    setRewriteResult(null);
    setFeedbackSubmitted(false);
    try {
      const res = await fetch("/api/rewrite", {
        method: "POST",
        body: JSON.stringify({ text: originalText, requirement: rewriteRequirement }),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "改写失败");
      setRewriteResult(data);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "改写失败，请重试");
    } finally {
      setRewriteLoading(false);
    }
  };

  // 提交反馈
  const submitFeedback = async (rating: number) => {
    if (!rewriteResult) return;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          rating,
          originalText,
          requirement: rewriteRequirement,
          rewritten: rewriteResult.rewritten,
          score: rewriteResult.score,
        }),
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        setFeedbackSubmitted(true);
        toast.success(rating >= 4 ? "感谢好评！AI 会继续保持这种风格" : "收到反馈，AI 会反思改进");
      }
    } catch {
      toast.error("反馈提交失败");
    }
  };

  // 选题 - 页面加载时自动获取热点
  useEffect(() => {
    if (tab === "topics" && douyinTopics.length === 0 && weixinTopics.length === 0) {
      handleTopics(false);
    }
  }, [tab]);

  // 选题
  const handleTopics = async (withRecommendation = true) => {
    setTopicLoading(true);
    if (!withRecommendation) {
      setRecommendedTopics([]);
    }
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        body: JSON.stringify({ 
          industry: topicIndustry, 
          form: topicForm,
          requirement: withRecommendation ? topicRequirement : "",
          getRecommendation: withRecommendation 
        }),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "获取选题失败");
      setDouyinTopics(data.douyinTopics || []);
      setWeixinTopics(data.weixinTopics || []);
      if (withRecommendation) {
        setRecommendedTopics(data.recommended || []);
      }
    } catch (e: unknown) {
      if (withRecommendation) {
        toast.error(e instanceof Error ? e.message : "获取选题失败，请重试");
      }
    } finally {
      setTopicLoading(false);
    }
  };

  const analyzeCards = analyzeResult
    ? [
        { title: "🪝 钩子分析", content: analyzeResult.hook, color: "from-pink-500/20 to-rose-500/10" },
        { title: "🏗️ 内容结构", content: analyzeResult.structure, color: "from-blue-500/20 to-indigo-500/10" },
        { title: "💥 爆点分析", content: analyzeResult.highlights, color: "from-yellow-500/20 to-orange-500/10" },
        { title: "🎭 情绪节奏", content: analyzeResult.emotion, color: "from-purple-500/20 to-violet-500/10" },
        { title: "📋 可复用框架", content: analyzeResult.template, color: "from-green-500/20 to-emerald-500/10" },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center space-y-3 pt-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
          短视频创作工具
        </h1>
        <p className="text-white/40 text-base">拆解爆款结构 · 改写爆款文案 · 智能选题推荐</p>
      </div>

      {/* 功能切换 */}
      <div className="flex justify-center gap-3 flex-wrap">
        <button
          onClick={() => setTab("analyze")}
          className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
            tab === "analyze"
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
              : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
          }`}
        >
          🔍 结构拆解
        </button>
        <button
          onClick={() => setTab("rewrite")}
          className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
            tab === "rewrite"
              ? "bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg shadow-orange-500/20"
              : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
          }`}
        >
          ✨ 爆款改文
        </button>
        <button
          onClick={() => setTab("topics")}
          className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
            tab === "topics"
              ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20"
              : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
          }`}
        >
          🎯 智能选题
        </button>
      </div>

      {/* 拆解功能 */}
      {tab === "analyze" && (
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-5">
            <textarea
              value={analyzeText}
              onChange={(e) => setAnalyzeText(e.target.value)}
              placeholder="粘贴视频文案、字幕或脚本内容...

例如：
「你有没有遇到过这种情况，明明很努力了，结果却差强人意？
今天教你三招，让你效率翻倍...」"
              rows={10}
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder-white/20 resize-none focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <button
              onClick={handleAnalyze}
              disabled={analyzeLoading}
              className="w-full py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/20"
            >
              {analyzeLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  AI 正在拆解中...
                </span>
              ) : (
                "🚀 开始拆解"
              )}
            </button>
          </div>

          {analyzeResult && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white/70 border-b border-white/10 pb-3">📊 拆解结果</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analyzeCards.map((card) => (
                  <div
                    key={card.title}
                    className={`bg-gradient-to-br ${card.color} border border-white/10 rounded-2xl p-5 space-y-3`}
                  >
                    <h3 className="font-bold text-base">{card.title}</h3>
                    <div className="prose prose-invert prose-sm max-w-none text-white/70">
                      <ReactMarkdown>{card.content}</ReactMarkdown>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 改文功能 */}
      {tab === "rewrite" && (
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-5">
            {/* 上格：改写需求 */}
            <div className="space-y-2">
              <label className="text-sm text-white/60 font-medium">📌 改写需求</label>
              <textarea
                value={rewriteRequirement}
                onChange={(e) => setRewriteRequirement(e.target.value)}
                placeholder="描述你希望如何改写文案...

例如：
「保持字数，优化表达，让文案更有感染力」
「精简到60秒口播，保留核心观点」
「扩展细节，增加案例，让内容更充实」
「把开头改得更吸引人，加入悬念钩子」
「整体风格改成搞笑吐槽风」"
                rows={4}
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder-white/20 resize-none focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>

            {/* 下格：原始文案 */}
            <div className="space-y-2">
              <label className="text-sm text-white/60 font-medium">📝 原始文案</label>
              <textarea
                value={originalText}
                onChange={(e) => setOriginalText(e.target.value)}
                placeholder="粘贴你的原始文案..."
                rows={8}
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder-white/20 resize-none focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>

            <button
              onClick={handleRewrite}
              disabled={rewriteLoading}
              className="w-full py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-400 hover:to-rose-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-orange-500/20"
            >
              {rewriteLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  AI 正在改写中...
                </span>
              ) : (
                "✨ 开始改写"
              )}
            </button>
          </div>

          {/* 改写结果 */}
          {rewriteResult && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white/70 border-b border-white/10 pb-3">📝 改写结果</h2>
              
              {/* 爆款评分 */}
              <div className="bg-gradient-to-r from-orange-500/20 to-rose-500/10 border border-white/10 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-base">🏆 爆款潜力评分</h3>
                  <span className="text-3xl font-bold text-orange-400">{rewriteResult.score}<span className="text-base text-white/40">/100</span></span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-orange-500 to-rose-500 rounded-full transition-all duration-500"
                    style={{ width: `${rewriteResult.score}%` }}
                  />
                </div>
              </div>

              {/* 结构拆解 */}
              {rewriteResult.structure && (
                <div className="bg-gradient-to-br from-blue-500/10 to-indigo-500/5 border border-white/10 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-base">🏗️ 原文案结构拆解</h3>
                  <div className="prose prose-invert prose-sm max-w-none text-white/70">
                    <ReactMarkdown>{rewriteResult.structure}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* 钩子优化 */}
              {rewriteResult.hookAnalysis && (
                <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/5 border border-white/10 rounded-2xl p-5 space-y-4">
                  <h3 className="font-bold text-base">🪝 钩子优化</h3>
                  
                  {/* 原文案钩子 */}
                  <div className="bg-black/20 rounded-lg p-3">
                    <p className="text-xs text-white/40 mb-1">原文案钩子</p>
                    <p className="text-sm text-white/60">{rewriteResult.hookAnalysis.original}</p>
                  </div>
                  
                  {/* 优化选项 */}
                  <div className="space-y-2">
                    <p className="text-xs text-white/40">优化选项（AI 推荐）</p>
                    {rewriteResult.hookAnalysis.options?.map((option, index) => (
                      <div 
                        key={index}
                        className={`p-3 rounded-lg border ${option.hook === rewriteResult.hookAnalysis?.selected ? 'border-green-500/50 bg-green-500/10' : 'border-white/10 bg-white/5'}`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs px-2 py-0.5 rounded bg-white/10 text-white/60">{option.type}</span>
                          {option.hook === rewriteResult.hookAnalysis?.selected && (
                            <span className="text-xs text-green-400">✓ 已选用</span>
                          )}
                        </div>
                        <p className="text-sm text-white/80 font-medium">{option.hook}</p>
                        <p className="text-xs text-white/40 mt-1">{option.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 改写后的文案 */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-base">✨ 改写后文案（使用优化钩子）</h3>
                <div className="bg-black/30 rounded-xl p-4 text-sm text-white/80 whitespace-pre-wrap leading-relaxed">
                  {rewriteResult.rewritten}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(rewriteResult.rewritten || "");
                    toast.success("已复制到剪贴板");
                  }}
                  className="text-xs text-white/40 hover:text-white/60 transition-colors"
                >
                  📋 点击复制文案
                </button>
              </div>

              {/* 最终审核 */}
              <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 border border-white/10 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-base">🔍 最终审核报告</h3>
                <div className="prose prose-invert prose-sm max-w-none text-white/70">
                  <ReactMarkdown>{rewriteResult.review}</ReactMarkdown>
                </div>
              </div>

              {/* 改进建议 */}
              {rewriteResult.suggestions && rewriteResult.suggestions.length > 0 && (
                <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/5 border border-white/10 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-base">💡 改进建议</h3>
                  <ul className="space-y-2">
                    {rewriteResult.suggestions.map((suggestion, index) => (
                      <li key={index} className="text-sm text-white/70 flex items-start gap-2">
                        <span className="text-yellow-400">•</span>
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 用户评分 */}
              <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border border-white/10 rounded-2xl p-5 space-y-4">
                <h3 className="font-bold text-base">
                  {feedbackSubmitted ? "✅ 反馈已收到，谢谢！" : "⭐ 对这次改写满意吗？"}
                </h3>
                {!feedbackSubmitted && (
                  <>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => submitFeedback(star)}
                          className="text-2xl hover:scale-110 transition-transform"
                        >
                          ⭐
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-white/40">点击星星评分，帮助 AI 越改越好</p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 选题功能 */}
      {tab === "topics" && (
        <div className="space-y-6">
          {/* 筛选条件 */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-5">
            {/* 第一行：赛道 + 内容形式 */}
            <div className="grid grid-cols-2 gap-4">
              {/* 赛道 */}
              <div className="space-y-2">
                <label className="text-sm text-white/60 font-medium">🏷️ 赛道</label>
                <input
                  type="text"
                  value={topicIndustry}
                  onChange={(e) => setTopicIndustry(e.target.value)}
                  placeholder="例如：财经、美食、美妆、职场、情感、育儿..."
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder-white/20 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
              {/* 内容形式 */}
              <div className="space-y-2">
                <label className="text-sm text-white/60 font-medium">🎬 内容形式</label>
                <input
                  type="text"
                  value={topicForm}
                  onChange={(e) => setTopicForm(e.target.value)}
                  placeholder="例如：口播、剧情、测评、干货、段子、Vlog..."
                  className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder-white/20 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
            </div>

            {/* 第二行：账号定位/需求描述 */}
            <div className="space-y-2">
              <label className="text-sm text-white/60 font-medium">💡 账号定位/需求</label>
              <textarea
                value={topicRequirement}
                onChange={(e) => setTopicRequirement(e.target.value)}
                placeholder="描述你的账号定位、目标用户、内容风格等...

例如：
「我是做知识付费的，讲股票投资」
「目标用户是30-50岁的职场人士，想学理财」"
                rows={3}
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder-white/20 resize-none focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            <button
              onClick={() => handleTopics(true)}
              disabled={topicLoading}
              className="w-full py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-500/20"
            >
              {topicLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  正在分析热点...
                </span>
              ) : (
                "🎯 获取选题推荐"
              )}
            </button>
          </div>

          {/* 热点话题 - 双列布局（没有推荐选题时才显示） */}
          {(douyinTopics.length > 0 || weixinTopics.length > 0) && recommendedTopics.length === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 抖音热点 */}
              {douyinTopics.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-white/70 border-b border-white/10 pb-3">🔥 抖音 · 今日热点 TOP10</h2>
                  <div className="space-y-2">
                    {douyinTopics.map((topic, index) => (
                      <div
                        key={index}
                        className="bg-white/5 border border-white/10 rounded-lg px-4 py-3 flex items-center gap-3"
                      >
                        <span className={`text-sm font-bold w-6 text-center ${index < 3 ? "text-pink-400" : "text-white/40"}`}>
                          {index + 1}
                        </span>
                        <span className="flex-1 text-sm text-white/80 truncate">{topic.title}</span>
                        <span className="text-xs text-pink-400 shrink-0">🔥 {topic.heat > 10000 ? `${(topic.heat / 10000).toFixed(1)}万` : topic.heat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

                {/* 微博热点 */}
              {weixinTopics.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-white/70 border-b border-white/10 pb-3">🔥 微博 · 今日热点 TOP10</h2>
                  <div className="space-y-2">
                    {weixinTopics.map((topic, index) => (
                      <div
                        key={index}
                        className="bg-white/5 border border-white/10 rounded-lg px-4 py-3 flex items-center gap-3"
                      >
                        <span className={`text-sm font-bold w-6 text-center ${index < 3 ? "text-orange-400" : "text-white/40"}`}>
                          {index + 1}
                        </span>
                        <span className="flex-1 text-sm text-white/80 truncate">{topic.title}</span>
                        <span className="text-xs text-orange-400 shrink-0">🔥 {topic.heat > 10000 ? `${(topic.heat / 10000).toFixed(1)}` : topic.heat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 推荐选题 - 只有用户点击推荐按钮后才显示 */}
          {recommendedTopics.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white/70 border-b border-white/10 pb-3">✨ 为你推荐的10个爆款选题</h2>
              <div className="space-y-3">
                {recommendedTopics.map((topic, index) => {
                  // 解析选题内容：标题 | 推荐理由
                  const parts = topic.split("|");
                  const title = parts[0]?.trim() || topic;
                  const reason = parts[1]?.trim() || "";
                  
                  return (
                    <div
                      key={index}
                      className="bg-gradient-to-r from-cyan-500/10 to-blue-500/5 border border-white/10 rounded-xl p-4 hover:border-cyan-500/30 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-lg font-bold text-cyan-400 shrink-0">{index + 1}</span>
                        <div className="flex-1">
                          <p className="text-sm text-white font-medium">{title}</p>
                          {reason && (
                            <p className="text-xs text-white/50 mt-1">{reason}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
