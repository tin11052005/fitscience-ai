export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({ error: "尚未設定 Gemini API Key" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const prompt = body?.prompt?.trim();

    if (!prompt) {
      return res.status(400).json({ error: "缺少 prompt 內容" });
    }

    const model = body?.model?.trim() || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const rawText = await geminiRes.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      return res.status(geminiRes.status || 502).json({
        error: "Gemini 回傳非 JSON 格式",
        detail: rawText.slice(0, 300),
      });
    }

    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({
        error: data?.error?.message || "Gemini API 請求失敗",
      });
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part?.text || "")
        .join("")
        .trim() || "";

    return res.status(200).json({ text, raw: data });
  } catch (err) {
    return res.status(500).json({
      error: "伺服器呼叫 Gemini 發生錯誤",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
