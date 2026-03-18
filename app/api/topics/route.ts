import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.IFLOW_API_KEY;
const BASE_URL = process.env.IFLOW_BASE_URL || "https://apis.iflow.cn/v1";
const MODEL = process.env.IFLOW_MODEL || "deepseek-v3.2";

// 抖音热榜 API
const DOUYIN_HOT_API = "https://api.qqsuu.cn/api/dm-douyinhot";
// 微博热榜 API
const WEIBO_HOT_API = "https://api.qqsuu.cn/api/dm-weibohot";

// 获取抖音实时热榜
async function getDouyinHot(): Promise<{ title: string; heat: number }[]> {
  try {
    const res = await fetch(DOUYIN_HOT_API, { next: { revalidate: 1800 } });
    const data = await res.json();
    if (data.code === 200 && data.data?.list) {
      return data.data.list.slice(0, 10).map((item: { word: string; hotindex: number }) => ({
        title: item.word,
        heat: item.hotindex,
      }));
    }
  } catch (e) {
    console.error("抖音热榜获取失败:", e);
  }
  return [];
}

// 获取微博实时热榜作为全网热点
async function getWeiboHot(): Promise<{ title: string; heat: number }[]> {
  try {
    const res = await fetch(WEIBO_HOT_API, { next: { revalidate: 1800 } });
    const data = await res.json();
    if (data.code === 200 && data.data?.list) {
      return data.data.list.slice(0, 10).map((item: { hotword: string; hotwordnum: string }, index: number) => {
        let heat = 0;
        const numStr = item.hotwordnum?.replace(/\s/g, "").replace("万", "") || "";
        // 如果热度为空，根据排名给一个递减的热度值
        if (!numStr) {
          heat = (10 - index) * 10000 + Math.floor(Math.random() * 5000);
        } else {
          heat = parseInt(numStr) || 0;
        }
        return { title: item.hotword, heat };
      });
    }
  } catch (e) {
    console.error("微博热榜获取失败:", e);
  }
  return [];
}

// 用AI根据用户需求，全网搜索推荐选题
async function getRecommendedTopics(
  industry: string,
  form: string,
  requirement: string
): Promise<string[]> {
  try {
    // 获取当前真实时间
    const now = new Date();
    const currentDate = now.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
    const currentYear = now.getFullYear();

    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: `你是一位专业的短视频选题策划师。根据用户的需求，推荐当前全网流量最大的10个选题。

## 重要时间信息
今天是：${currentDate}
当前年份：${currentYear}年

## 关键约束（必须遵守）
1. 禁止生成包含过时年份的话题（如2024、2025年已过时）
2. 禁止生成明显过时的内容（如"2024下半年"、"去年"等）
3. 可以生成未来预测类话题（如"2027年趋势"）
4. 优先推荐当前正在发生的热点事件
5. 优先推荐 evergreen（常青）话题，不受时间限制

## 选题要求
- 选题必须与用户赛道高度相关
- 内容形式要符合用户指定的形式
- 是当前全网最热门的话题
- 话题要真实、可验证、有流量

直接输出JSON数组，每个元素格式：
"选题标题 | 推荐理由"`,
          },
          {
            role: "user",
            content: `今天是${currentDate}。请帮我推荐10个当前全网流量最大的选题：

- 赛道：${industry || "未填写"}
- 内容形式：${form || "未填写"}
- 需求：${requirement || "未填写"}

请记住：今天是${currentYear}年，禁止生成2024、2025年等过时话题！`,
          },
        ],
        temperature: 0.8,
        max_tokens: 2000,
      }),
    });
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]).slice(0, 10);
    }
  } catch (e) {
    console.error("推荐选题生成失败:", e);
  }
  return [];
}

export async function POST(req: NextRequest) {
  try {
    const { industry, form, requirement, getRecommendation = true } = await req.json();

    // 并行获取抖音和微博热榜
    const [douyinTopics, weiboTopics] = await Promise.all([
      getDouyinHot(),
      getWeiboHot(),
    ]);

    // 如果不需要推荐，直接返回热点
    if (!getRecommendation) {
      return NextResponse.json({
        douyinTopics,
        weixinTopics: weiboTopics,
        recommended: [],
      });
    }

    // 如果有用户需求，生成推荐选题
    let recommended: string[] = [];
    if (industry || form || requirement) {
      recommended = await getRecommendedTopics(industry, form, requirement);
    }

    return NextResponse.json({
      douyinTopics,
      weixinTopics: weiboTopics,
      recommended,
    });
  } catch (error: unknown) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "服务器错误" },
      { status: 500 }
    );
  }
}
