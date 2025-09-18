export async function handler(event) {
  try {
    if (event.httpMethod !== "POST") {
      return { statusCode: 405, body: "Method Not Allowed" };
    }
    const { text, voice = "alloy", format = "mp3" } = JSON.parse(event.body || "{}");
    if (!text || !text.trim()) return { statusCode: 400, body: "文本为空" };

    const API_KEY = process.env.OPENAI_API_KEY;
    const API_BASE = (process.env.OPENAI_BASE_URL || "https://api.videocaptioner.cn/v1").replace(/\/+$/,"");
    const MODEL_TTS = process.env.MODEL_TTS || "gpt-4o-mini-tts";

    const headers = { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" };
    const url = API_BASE + "/audio/speech";
    const payload = { model: MODEL_TTS, voice, input: text, format };

    const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
    if (!r.ok) {
      const txt = await r.text();
      return { statusCode: r.status, body: txt };
    }
    const arrBuf = await r.arrayBuffer();
    const body = Buffer.from(arrBuf);
    const mime = format.toLowerCase() === "wav" ? "audio/wav" : "audio/mpeg";
    const filename = `speech.${format.toLowerCase()}`;

    return {
      statusCode: 200,
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="${filename}"`
      },
      body: body.toString("base64"),
      isBase64Encoded: true
    };
  } catch (e) {
    return { statusCode: 500, body: String(e) };
  }
}
