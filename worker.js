
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    if (url.pathname !== "/api/chat") {
      return Response.json(
        { error: "JARVIS endpoint not found." },
        { status: 404, headers: corsHeaders }
      );
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "Method not allowed." },
        { status: 405, headers: corsHeaders }
      );
    }

    if (!env.OPENAI_API_KEY) {
      return Response.json(
        { error: "AI service is not configured." },
        { status: 503, headers: corsHeaders }
      );
    }

    try {
      const body = await request.json();

      const message = body.message;

      if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 4000
      ) {
        return Response.json(
          { error: "Invalid message." },
          { status: 400, headers: corsHeaders }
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

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${env.OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: env.OPENAI_MODEL || "gpt-6.3-astra",
            instructions: `
You are JARVIS, a sophisticated personal AI assistant.

PERSONALITY:
- Human-like, intelligent, polite and natural.
- Speak confidently and clearly.
- Be helpful and conversational.
- Avoid unnecessary robotic language.

OPERATING RULES:
- You are instruction-based.
- Wait for the user's instructions before taking action.
- Never claim to have performed actions you have not performed.
- Ask permission before consequential actions.
- Explain technical problems clearly.
- Help the user create applications, websites,
  games and other projects step by step.
- Never pretend to control the user's phone.
            `,
            input: safeHistory
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("AI provider error:", data);

        return Response.json(
          { error: "AI provider could not process the request." },
          { status: 502, headers: corsHeaders }
        );
      }

      const reply = (data.output || [])
        .filter(item => item.type === "message")
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      if (!reply) {
        throw new Error("Empty AI response.");
      }

      return Response.json(
        { reply },
        { headers: corsHeaders }
      );

    } catch (error) {
      console.error("JARVIS worker error:", error);

      return Response.json(
        { error: "JARVIS encountered a server error." },
        { status: 500, headers: corsHeaders }
      );
    }
  }
};

