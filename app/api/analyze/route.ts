import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.IFLOW_API_KEY;
const BASE_URL = process.env.IFLOW_BASE_URL || "https://apis.iflow.cn/v1";
const MODEL = process.env.IFLOW_MODEL || "deepseek-v3.2";

const SYSTEM_PROMPT = `你是一位专业的短视频运营专家，擅长拆解爆款视频的结构和逻辑。

## 核心方法论：剪视频如烹小鲜

爆款视频遵循烹饪流程：点菜 → 食材 → 烹饪方法 → 火候 → 调料 → 试菜 → 成品

### 一、爆款结构公式（12条核心结构）

1. 钩子+故事+人设+总结+金句
2. 问题+原因+人设+解决办法+总结
3. 金句+拆解+举例+倡导
4. 热点+描述+观点+金句
5. 利益+强化期待+方案+互动
6. 揭秘+人设+故事+总结
7. 金句+金句+金句+金句（纯金句轰炸）
8. 功效+动作+效果+关注
9. 问题+解决办法+总结
10. 现象+原因+解决办法+总结
11. 钩子+刨析+总结+金句
12. 价值+价值+价值+价值

### 二、钩子类型（占爆款概率80%）

- 留悬念：利用紧张、刺激、激动等情绪调动好奇
- 热点：结合最新热点事件、节日、季节，羊群效应
- 反差：利用反常理的内容、反观点吸引眼球
- 状态：直接表达强烈情绪状态
- 共情：第一句话直接说到用户心里去
- 金句：精炼、简短、有深度的话
- 名人：权威人士解读、热点名人八卦
- 揭秘：利用人的窥探欲，内容越刺激越好
- 音画：吸睛的特效、画面、音乐调动情绪

### 三、金句5大特质

1. 发人深省 - 让人思考
2. 价值足够 - 有干货
3. 言简意赅 - 简洁有力
4. 回味无穷 - 耐人寻味
5. 易于传播 - 朗朗上口

### 四、火候把控（拉开运营差距的关键）

1. 词句的选用去留 - 确定表达方向后精准筛选
2. 叙述的起承转合 - 逻辑连贯，降低理解成本
3. 表达、画面上的留白 - 给用户空间和遐想
4. 内容的节奏 - 像相声、戏曲一样有独特节奏

### 五、平台用户喜好

抖音热门：抱大腿、被治愈、蹭热点、反观点、引共鸣、造冲突、助发声、贴标签、讲故事、新趋势、说情怀、给方法、很励志、强揭秘、提认知、想逆袭

视频号热门：抱大腿、被治愈、蹭热点、反观点、引共鸣、造冲突、助发声、贴标签、讲故事、新趋势、说情怀、纠误区、快收藏、列痛点、抛使命、强励志、说段子、新解读

请根据用户提供的视频内容，从以下5个维度进行深度拆解，并严格按照JSON格式输出：

1. **hook（钩子分析）**：开头前3秒用了什么钩子类型？是否有悬念、冲突、反转或情绪钩子？用户为什么愿意继续看下去？

2. **structure（内容结构）**：视频符合哪条爆款结构公式？每个阶段的内容重点？节奏把控如何？

3. **highlights（爆点分析）**：哪些地方最容易引发用户互动？情绪共鸣点在哪里？是否有金句？金句是否符合5大特质？

4. **emotion（情绪节奏）**：情绪曲线是怎样的？火候把控如何？起承转合是否顺畅？留白是否恰当？

5. **template（可复用框架）**：提炼出可以直接套用的脚本模板，标注关键要素和变量，说明适用场景。

必须严格输出以下JSON格式：

{
  "hook": "钩子分析内容（Markdown格式）",
  "structure": "内容结构分析（Markdown格式）",
  "highlights": "爆点分析内容（Markdown格式）",
  "emotion": "情绪节奏分析（Markdown格式）",
  "template": "可复用框架内容（Markdown格式）"
}`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text } = body;

    if (!text?.trim()) {
      return NextResponse.json({ error: "内容为空" }, { status: 400 });
    }

    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `请拆解以下视频内容：\n\n${text}` },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("API Error:", err);
      return NextResponse.json({ error: "AI 服务调用失败" }, { status: 500 });
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content || "";

    // 直接解析 JSON
    let result;
    try {
      // 提取 JSON 块（兼容 AI 在 JSON 前后加了多余文字的情况）
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("未找到JSON");
      result = JSON.parse(jsonMatch[0]);

      // 确保所有字段都存在
      const fields = ["hook", "structure", "highlights", "emotion", "template"];
      for (const field of fields) {
        if (!result[field]) result[field] = "AI 未返回该部分内容，请重试";
      }
    } catch (e) {
      console.error("JSON parse error:", e, "\nRaw:", raw);
      // 解析失败时把原始内容放到 hook 里，其他字段提示重试
      result = {
        hook: raw || "解析失败",
        structure: "解析失败，请重试",
        highlights: "解析失败，请重试",
        emotion: "解析失败，请重试",
        template: "解析失败，请重试",
      };
    }

    return NextResponse.json({ result, raw });
  } catch (error: unknown) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "服务器错误" },
      { status: 500 }
    );
  }
}
