import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const FEEDBACK_FILE = path.join(process.cwd(), "feedback", "rewrite-feedback.json");

interface FeedbackItem {
  id: string;
  rating: number;
  originalText: string;
  requirement: string;
  rewritten: string;
  aiScore: number;
  timestamp: string;
}

// 确保反馈目录存在
async function ensureFeedbackDir() {
  const dir = path.dirname(FEEDBACK_FILE);
  try {
    await fs.access(dir);
  } catch {
    await fs.mkdir(dir, { recursive: true });
  }
}

// 读取所有反馈
async function readFeedback(): Promise<FeedbackItem[]> {
  try {
    await ensureFeedbackDir();
    const data = await fs.readFile(FEEDBACK_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}

// 保存反馈
async function saveFeedback(feedback: FeedbackItem[]) {
  await ensureFeedbackDir();
  await fs.writeFile(FEEDBACK_FILE, JSON.stringify(feedback, null, 2));
}

export async function POST(req: NextRequest) {
  try {
    const { rating, originalText, requirement, rewritten, score } = await req.json();

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "评分必须是1-5" }, { status: 400 });
    }

    const feedback: FeedbackItem = {
      id: Date.now().toString(),
      rating,
      originalText: originalText?.slice(0, 500) || "",
      requirement: requirement?.slice(0, 200) || "",
      rewritten: rewritten?.slice(0, 500) || "",
      aiScore: score || 0,
      timestamp: new Date().toISOString(),
    };

    const allFeedback = await readFeedback();
    allFeedback.push(feedback);
    
    // 只保留最近100条反馈
    if (allFeedback.length > 100) {
      allFeedback.shift();
    }
    
    await saveFeedback(allFeedback);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Feedback error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "保存失败" },
      { status: 500 }
    );
  }
}

// 获取反馈统计（用于 AI 学习）
export async function GET() {
  try {
    const feedback = await readFeedback();
    
    // 计算平均分
    const avgRating = feedback.length > 0 
      ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length 
      : 0;
    
    // 获取高评分案例（4-5星）
    const highRated = feedback
      .filter(f => f.rating >= 4)
      .slice(-10);
    
    // 获取低评分案例（1-2星）
    const lowRated = feedback
      .filter(f => f.rating <= 2)
      .slice(-10);

    return NextResponse.json({
      total: feedback.length,
      avgRating: Math.round(avgRating * 10) / 10,
      highRated,
      lowRated,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取失败" },
      { status: 500 }
    );
  }
}
