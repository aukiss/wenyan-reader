export async function handler(event) {
  try {
    if (event.httpMethod !== "POST") {
      return { statusCode: 405, body: "Method Not Allowed" };
    }
    const { text } = JSON.parse(event.body || "{}");
    if (!text || !text.trim()) {
      return { statusCode: 400, body: "文本为空" };
    }

    const API_KEY = process.env.OPENAI_API_KEY;
    const API_BASE = (process.env.OPENAI_BASE_URL || "https://api.videocaptioner.cn/v1").replace(/\/+$/,"");
    const MODEL_SEG = process.env.MODEL_SEG || "gpt-4o-mini";

    const prompt = "你是小学语文老师。请为下面的文言文自动标点断句并换行：要求：只输出断好句的正文；保留原词序；使用中文标点；问句用问号；每个句子独立一行，便于朗读。\n\n【原文】\n" + text;

    // First, try /responses (new API). If it fails, fall back to /chat/completions.
    const headers = { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" };

    async function tryResponses() {
      const url = API_BASE + "/responses";
      const payload = { model: MODEL_SEG, input: [{ role: "user", content: prompt }] };
      const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error(`responses HTTP ${r.status}`);
      const data = await r.json();
      if (data.output_text) return data.output_text.trim();
      const blocks = data.output?.[0]?.content || [];
      const text = blocks.filter(b => b.type === "output_text").map(b => b.text).join("").trim();
      if (!text) throw new Error("empty responses");
      return text;
    }

    async function tryChat() {
      const url = API_BASE + "/chat/completions";
      const payload = { model: MODEL_SEG, messages: [{ role: "user", content: prompt }] };
      const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error(`chat HTTP ${r.status}`);
      const data = await r.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("empty chat");
      return text;
    }

    let segmented = "";
    try {
      segmented = await tryResponses();
    } catch (e) {
      segmented = await tryChat();
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ segmented })
    };
  } catch (e) {
    return { statusCode: 500, body: String(e) };
  }
}
