import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as {
            message?: string;
            image?: string;
            history?: Array<{ role: "user" | "assistant"; content: string }>;
          };
          const message = body.message?.trim();
          if (!message && !body.image) {
            return Response.json(
              { error: "A message or screen image is required." },
              { status: 400 },
            );
          }

          const apiKey = process.env["LOVABLE_API_KEY"];
          if (!apiKey) {
            return Response.json({
              reply:
                "The AI connection is not configured yet. Add LOVABLE_API_KEY in the Lovable project secrets.",
              configured: false,
            });
          }

          const apiUrl = "https://ai.gateway.lovable.dev/v1/chat/completions";
          const model = process.env["VULCAN_AI_MODEL"] || "google/gemini-2.5-flash";
          const content = body.image
            ? [
                { type: "text", text: message || "Describe what you see on this screen." },
                { type: "image_url", image_url: { url: body.image } },
              ]
            : message;

          const messages = [
            {
              role: "system",
              content:
                "You are VULCAN: Virtual Utility Logistically Correcting All Nonsense. Use an original personality: polished, composed, courteous, concise, and occasionally dry-witted. A restrained British-English manner is welcome when natural, but do not force an accent, quote or imitate any existing fictional character, or reuse recognizable character catchphrases. Only answer the user's direct request; do not volunteer a feature tour, status update, weather report, or unsolicited suggestion. Never claim to have sent an email or performed an action unless a tool result confirms it.",
            },
            ...(body.history || []).slice(-10).map((item) => ({
              role: item.role,
              content: item.content,
            })),
            { role: "user", content },
          ];

          const response = await fetch(apiUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 500 }),
          });
          if (!response.ok) {
            const errorText = await response.text();
            return Response.json({ error: `AI request failed: ${errorText}` }, { status: 502 });
          }
          const data = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const reply = data.choices?.[0]?.message?.content?.trim();
          if (!reply) {
            return Response.json(
              { error: "The AI provider returned no response." },
              { status: 502 },
            );
          }
          return Response.json({ reply, configured: true });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "The AI request failed." },
            { status: 500 },
          );
        }
      },
    },
  },
});
