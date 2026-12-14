import { createFileRoute } from "@tanstack/react-router";
import { getGoogleTokens } from "../../lib/google-session";

async function refreshTokens(tokens: Awaited<ReturnType<typeof getGoogleTokens>>) {
  if (!tokens) return null;
  if (tokens.expires_at > Date.now()) return tokens;
  if (!tokens.refresh_token) return null;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env["GOOGLE_CLIENT_ID"] || "",
      client_secret: process.env["GOOGLE_CLIENT_SECRET"] || "",
      refresh_token: tokens.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!response.ok) return null;
  const refreshed = (await response.json()) as { access_token: string; expires_in?: number };
  return {
    ...tokens,
    access_token: refreshed.access_token,
    expires_at: Date.now() + (refreshed.expires_in || 3600) * 1000,
  };
}

function gmailUrl(path: string) {
  return `https://gmail.googleapis.com/gmail/v1/users/me/${path}`;
}

export const Route = createFileRoute("/api/gmail")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const initial = await getGoogleTokens(request);
        if (!initial) return Response.json({ connected: false }, { status: 401 });
        const tokens = await refreshTokens(initial);
        if (!tokens) return Response.json({ connected: false }, { status: 401 });

        const url = new URL(request.url);
        const action = url.searchParams.get("action") || "status";
        if (action === "status") return Response.json({ connected: true });

        if (action === "messages") {
          const query = url.searchParams.get("q") || "";
          const maxResults = url.searchParams.get("max") || "10";
          const response = await fetch(
            gmailUrl(
              `messages?q=${encodeURIComponent(query)}&maxResults=${encodeURIComponent(maxResults)}`,
            ),
            { headers: { Authorization: `Bearer ${tokens.access_token}` } },
          );
          if (!response.ok)
            return Response.json({ error: "Could not list Gmail messages." }, { status: 502 });
          const data = (await response.json()) as { messages?: Array<{ id: string }> };
          const messages = await Promise.all(
            (data.messages || []).slice(0, 10).map(async ({ id }) => {
              const messageResponse = await fetch(
                gmailUrl(
                  `messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
                ),
                {
                  headers: { Authorization: `Bearer ${tokens.access_token}` },
                },
              );
              if (!messageResponse.ok) return null;
              return messageResponse.json();
            }),
          );
          return Response.json({ messages: messages.filter(Boolean) });
        }

        return Response.json({ error: "Unsupported Gmail action." }, { status: 400 });
      },
      POST: async ({ request }) => {
        const initial = await getGoogleTokens(request);
        if (!initial) return Response.json({ error: "Gmail is not connected." }, { status: 401 });
        const tokens = await refreshTokens(initial);
        if (!tokens)
          return Response.json({ error: "Gmail authorization expired." }, { status: 401 });

        const body = (await request.json()) as {
          action?: "send" | "draft" | "modify" | "trash";
          to?: string;
          subject?: string;
          body?: string;
          messageId?: string;
          addLabels?: string[];
          removeLabels?: string[];
          confirmed?: boolean;
        };
        const action = body.action;

        if (action === "draft" || action === "send") {
          if (action === "send" && body.confirmed !== true) {
            return Response.json(
              { error: "Email sending requires explicit confirmation." },
              { status: 400 },
            );
          }
          if (
            !body.to ||
            !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(body.to) ||
            !body.subject ||
            /[\r\n]/.test(body.subject) ||
            body.subject.length > 200 ||
            (body.body?.length || 0) > 100_000
          ) {
            return Response.json(
              {
                error: "Enter a valid recipient and subject. Subject and body length limits apply.",
              },
              { status: 400 },
            );
          }
          const raw = [
            `To: ${body.to}`,
            `Subject: ${body.subject}`,
            "Content-Type: text/plain; charset=utf-8",
            "",
            body.body || "",
          ].join("\r\n");
          const encoded = btoa(unescape(encodeURIComponent(raw)))
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");
          const response = await fetch(gmailUrl(action === "send" ? "messages/send" : "drafts"), {
            method: "POST",
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(
              action === "send" ? { raw: encoded } : { message: { raw: encoded } },
            ),
          });
          if (!response.ok)
            return Response.json({ error: `Gmail ${action} failed.` }, { status: 502 });
          return Response.json({ ok: true, result: await response.json() });
        }

        if ((action === "modify" || action === "trash") && body.messageId) {
          if (action === "trash" && body.confirmed !== true) {
            return Response.json(
              { error: "Moving a message to trash requires explicit confirmation." },
              { status: 400 },
            );
          }
          const path =
            action === "trash"
              ? `messages/${encodeURIComponent(body.messageId)}/trash`
              : `messages/${encodeURIComponent(body.messageId)}/modify`;
          const response = await fetch(gmailUrl(path), {
            method: "POST",
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              "Content-Type": "application/json",
            },
            body:
              action === "modify"
                ? JSON.stringify({
                    addLabelIds: body.addLabels || [],
                    removeLabelIds: body.removeLabels || [],
                  })
                : "{}",
          });
          if (!response.ok)
            return Response.json({ error: `Gmail ${action} failed.` }, { status: 502 });
          return Response.json({ ok: true, result: await response.json() });
        }

        return Response.json({ error: "Unsupported or incomplete Gmail action." }, { status: 400 });
      },
    },
  },
});
