
export async function onRequestPost({ request, env }) {
  try {
    if (!env.OPENAI_API_KEY) {
      return Response.json(
        { error: "JARVIS AI is not configured." },
        { status: 503 }
      );
    }

    const body = await request.json();

    if (
      typeof body.message !== "string" ||
      !body.message.trim() ||
      body.message.length > 4000
    ) {
      return Response.json(
        { error: "Invalid message." },
        { status: 400 }
      );
    }

    const history = Array.isArray(body.history)
      ? body.history.slice(-20)
      : [];

    const safeHistory = history
      .filter(item =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string"
      )
      .map(item => ({
        role: item.role,
        content: item.content.slice(0, 4000)
      }));

    const aiResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.3-astra",

          instructions: `
You are JARVIS, a human-like personal AI assistant.

PERSONALITY:
- Speak naturally and intelligently.
- Be polite, confident and conversational.
- Understand context.
- Give clear explanations.

INDEPENDENCE:
- Always wait for the user's instructions.
- Never secretly perform actions.
- Ask before consequential actions.
- Never claim to have performed an action you did not perform.

ABILITIES:
- Help create websites, applications and games.
- Write and debug code.
- Explain technical problems.
- Help plan and develop projects.
- Assist with everyday tasks.
          `,

          input: safeHistory
        })
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      console.error("AI error:", result);

      return Response.json(
        { error: "AI service failed." },
        { status: 502 }
      );
    }

    const reply = (result.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    if (!reply) {
      throw new Error("Empty AI response");
    }

    return Response.json({ reply });

  } catch (error) {
    console.error("JARVIS error:", error);

    return Response.json(
      { error: "JARVIS encountered an internal error." },
      { status: 500 }
    );
  }
}

