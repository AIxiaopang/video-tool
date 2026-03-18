import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const API_KEY = process.env.IFLOW_API_KEY;
const BASE_URL = process.env.IFLOW_BASE_URL || "https://apis.iflow.cn/v1";
const MODEL = process.env.IFLOW_MODEL || "deepseek-v3.2";
const FEEDBACK_FILE = path.join(process.cwd(), "feedback", "rewrite-feedback.json");

// 读取反馈学习
async function getLearningContext(): Promise<string> {
  try {
    const data = await fs.readFile(FEEDBACK_FILE, "utf-8");
    const feedback = JSON.parse(data);
    
    // 高评分案例（4-5星）
    const highRated = feedback.filter((f: any) => f.rating >= 4).slice(-5);
    // 低评分案例（1-2星）
    const lowRated = feedback.filter((f: any) => f.rating <= 2).slice(-5);
    
    let context = "";
    
    if (highRated.length > 0) {
      context += "\n\n## 历史高评分改写案例（4-5星，参考这些风格）：\n";
      highRated.forEach((f: any, i: number) => {
        context += `${i + 1}. 需求：${f.requirement}\n   改写效果：${f.rewritten?.slice(0, 100)}...\n\n`;
      });
    }
    
    if (lowRated.length > 0) {
      context += "\n## 历史低评分改写案例（1-2星，避免这些问题）：\n";
      lowRated.forEach((f: any, i: number) => {
        context += `${i + 1}. 问题：改写过于简短/自嗨/结构混乱\n   反面教材：${f.rewritten?.slice(0, 100)}...\n\n`;
      });
    }
    
    return context;
  } catch {
    return "";
  }
}

// 第一步：结构拆解
const STRUCTURE_PROMPT = `你是一位专业的短视频结构分析师。请分析原文案的结构，输出以下内容：

1. 原文案用了什么结构公式？（从12条公式中选择最接近的）
2. 钩子在哪里？怎么写的？效果如何？
3. 内容分几个部分？每部分的功能是什么？
4. 金句在哪里？
5. 结尾怎么处理？

输出格式：
{
  "structure": "结构分析（Markdown格式）",
  "hook": "原文案的钩子",
  "hookAnalysis": "钩子效果分析",
  "parts": ["第一部分功能", "第二部分功能", ...],
  "formula": "使用的结构公式名称"
}`;

// 第二步：钩子优化
const HOOK_OPTIMIZE_PROMPT = `你是一位顶级钩子设计专家。请根据原文案的钩子和用户需求，设计3个更强的钩子选项。

## 9种钩子类型（占爆款80%）
1. 留悬念：利用紧张、刺激、激动等情绪调动好奇
2. 热点：结合最新热点事件、节日、季节
3. 反差：利用反常理的内容、反观点吸引眼球
4. 状态：直接表达强烈情绪状态
5. 共情：第一句话直接说到用户心里去
6. 金句：精炼、简短、有深度的话
7. 名人：权威人士解读、热点名人八卦
8. 揭秘：利用人的窥探欲，内容越刺激越好
9. 音画：吸睛的特效、画面、音乐调动情绪

## 重要提醒
- 钩子要简短有力，3秒内抓住用户
- 避免自嗨，要站在用户角度思考
- 参考历史高评分案例的风格{{LEARNING_CONTEXT}}

输出格式：
{
  "originalHook": "原文案钩子",
  "optimizedHooks": [
    {"type": "钩子类型", "hook": "优化后的钩子1", "reason": "为什么这个更好"},
    {"type": "钩子类型", "hook": "优化后的钩子2", "reason": "为什么这个更好"},
    {"type": "钩子类型", "hook": "优化后的钩子3", "reason": "为什么这个更好"}
  ],
  "selectedHook": "推荐使用的钩子（从上面3个中选1个）"
}`;

// 第三步：保持结构改写
const REWRITE_PROMPT = `你是一位顶级短视频文案专家。请根据以下信息改写文案：

核心原则：
1. 使用优化后的钩子作为开头
2. 保持原文案的结构不变（段落数量、顺序、各部分功能）
3. 只改内容，不改结构
4. 优化词句，使其更有感染力
5. 植入符合5大特质的金句
6. 优化起承转合的节奏

金句5大特质：
- 发人深省、价值足够、言简意赅、回味无穷、易于传播

输出格式：
{
  "rewritten": "改写后的完整文案（使用优化后的钩子开头）"
}`;

// 第四步：最终审核评分
const REVIEW_PROMPT = `你是一位严格的短视频文案审核员。请根据爆款逻辑，对改写后的文案进行客观评分。

## 评分标准（满分100分）

1. **钩子强度（0-25分）**
   - 开头3秒是否足够吸睛？
   - 用了哪种钩子类型？效果如何？

2. **结构完整性（0-25分）**
   - 结构是否清晰？
   - 起承转合是否顺畅？

3. **内容质量（0-25分）**
   - 词句是否精准有力？
   - 是否有自嗨内容？
   - 是否符合用户需求？

4. **金句与传播（0-25分）**
   - 是否有可传播的金句？
   - 金句是否符合5大特质？
   - 整体是否有传播价值？

## 扣分项
- 开头没有优化：-10分
- 有自嗨内容：-10分
- 结构混乱：-10分
- 没有金句：-10分
- 长度大幅缩短：-10分

输出格式：
{
  "review": "详细审核报告（Markdown格式，包含各维度得分和具体点评）",
  "score": 85,
  "suggestions": ["改进建议1", "改进建议2", ...]
}`;

async function callAI(prompt: string, userContent: string): Promise<any> {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: userContent },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    throw new Error("AI 服务调用失败");
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";
  
  // 提取 JSON
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  throw new Error("无法解析 AI 返回内容");
}

export async function POST(req: NextRequest) {
  try {
    const { text, requirement } = await req.json();

    if (!text?.trim()) {
      return NextResponse.json({ error: "文案内容为空" }, { status: 400 });
    }
    if (!requirement?.trim()) {
      return NextResponse.json({ error: "改写需求为空" }, { status: 400 });
    }

    // 获取学习上下文
    const learningContext = await getLearningContext();
    
    // 替换提示词中的学习上下文
    const hookPromptWithLearning = HOOK_OPTIMIZE_PROMPT.replace("{{LEARNING_CONTEXT}}", learningContext);

    // 第一步：结构拆解
    console.log("Step 1: 结构拆解...");
    const structureResult = await callAI(
      STRUCTURE_PROMPT,
      `【原文案】\n${text}`
    );

    // 第二步：钩子优化（带学习上下文）
    console.log("Step 2: 钩子优化...");
    const hookResult = await callAI(
      hookPromptWithLearning,
      `【改写需求】\n${requirement}\n\n【原文案钩子】\n${structureResult.hook || text.slice(0, 100)}`
    );

    // 第三步：保持结构改写
    console.log("Step 3: 保持结构改写...");
    const rewriteResult = await callAI(
      REWRITE_PROMPT,
      `【改写需求】\n${requirement}\n\n【优化后的钩子】\n${hookResult.selectedHook}\n\n【原文案结构】\n${structureResult.structure}\n\n【原文案】\n${text}`
    );

    // 第四步：最终审核评分
    console.log("Step 4: 最终审核...");
    const reviewResult = await callAI(
      REVIEW_PROMPT,
      `【改写需求】\n${requirement}\n\n【改写后文案】\n${rewriteResult.rewritten}`
    );

    return NextResponse.json({
      structure: structureResult.structure,
      hookAnalysis: {
        original: hookResult.originalHook,
        options: hookResult.optimizedHooks,
        selected: hookResult.selectedHook,
      },
      rewritten: rewriteResult.rewritten,
      review: reviewResult.review,
      suggestions: reviewResult.suggestions,
      score: reviewResult.score,
    });
  } catch (error: unknown) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "服务器错误" },
      { status: 500 }
    );
  }
}
