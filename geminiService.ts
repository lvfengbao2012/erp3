
import { GoogleGenAI, Type } from "@google/genai";

// Initialize the GoogleGenAI client with the API key from environment variables.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getInventoryInsights = async (inventoryData: any) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `你是一位专业的供应链分析师。请分析以下电子元器件库存数据，并提供3条关于采购、库存优化或风险预警的关键见解或建议。请使用中文回答：${JSON.stringify(inventoryData)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ['低', '中', '高'] }
                },
                required: ['title', 'description', 'priority']
              }
            }
          },
          required: ['insights']
        }
      }
    });

    // The response.text property directly returns the generated string.
    return JSON.parse(response.text || '{"insights": []}');
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return { insights: [{ title: "分析不可用", description: "暂时无法获取 AI 分析建议。", priority: "低" }] };
  }
};

export const chatWithERP = async (message: string, context: any) => {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `上下文：你是“宏一进销存管理系统”的 AI 助手。当前库存概览：${JSON.stringify(context.summary)}。
        用户问题：${message}`,
        config: {
          systemInstruction: "你负责协助管理电子元器件仓库。请使用中文回答，语气简洁、专业。"
        }
      });
      // Accessing the text property directly.
      return response.text;
    } catch (error) {
      return "抱歉，我目前连接不上大脑，请稍后再试。";
    }
}
