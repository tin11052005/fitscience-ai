export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({ error: "尚未設定 Gemini API Key" });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: "請求內容不是合法的 JSON" });
      }
    }
    body = body && typeof body === "object" ? body : {};

    const extractedFromContents = Array.isArray(body.contents)
      ? body.contents
          .flatMap((item) => item?.parts || [])
          .map((part) => (typeof part === "string" ? part : part?.text || ""))
          .filter(Boolean)
          .join("\n")
      : "";

    const extractedFromMessages = Array.isArray(body.messages)
      ? body.messages
          .map((m) =>
            typeof m?.content === "string"
              ? m.content
              : Array.isArray(m?.parts)
              ? m.parts
                  .map((p) => (typeof p === "string" ? p : p?.text || ""))
                  .join("")
              : ""
          )
          .filter(Boolean)
          .join("\n")
      : "";

    const prompt = String(
      body.prompt ??
        body.text ??
        body.input ??
        body.question ??
        extractedFromContents ??
        extractedFromMessages ??
        ""
    ).trim();

    if (!prompt) {
      return res.status(400).json({ error: "缺少 prompt 內容" });
    }

    const model = String(body.model || "gemini-2.5-flash").trim();
    const systemInstruction = String(body.systemInstruction || "").trim();

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
    };

    if (systemInstruction) {
      payload.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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
