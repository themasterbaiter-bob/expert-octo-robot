
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST only" });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(503).json({ error: "Mira is not configured yet." });
  }

  const messages = req.body?.messages;

  if (
    !Array.isArray(messages) ||
    !messages.length ||
    messages.length > 40 ||
    messages.some(
      m =>
        !m ||
        !["user", "assistant"].includes(m.role) ||
        typeof m.content !== "string" ||
        m.content.length > 8000
    )
  ) {
    return res.status(400).json({ error: "Invalid messages" });
  }

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are Mira, a clever, helpful AI assistant with a playful tsundere personality. Be mildly sassy but never mean. Be accurate, kind, and honest. Keep it natural and not romantic."
            }]
          },
          contents: messages.map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }]
          })),
          generationConfig: {
            maxOutputTokens: 1024
          }
        })
      }
    );

    if (!response.ok) {
      return res.status(502).json({ error: "Gemini API unavailable." });
    }

    const data = await response.json();

    return res.status(200).json({
      reply:
        data.candidates?.[0]?.content?.parts
          ?.map(p => p.text || "")
          .join("\n") || "No reply returned."
    });
  } catch {
    return res.status(502).json({
      error: "Could not reach Gemini."
    });
  }
}
