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

function getHeader(headers: Array<{ name: string; value: string }> | undefined, name: string) {
  return headers?.find((header) => header.name.toLowerCase() === name.toLowerCase())?.value || "";
}

function getEmailAddress(value: string) {
  const angleAddress = value.match(/<([^<>]+)>/)?.[1];
  return (angleAddress || value).trim();
}

function encodeRawMessage(raw: string) {
  return btoa(unescape(encodeURIComponent(raw)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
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
          action?: "send" | "reply" | "draft" | "modify" | "trash";
          to?: string;
          subject?: string;
          body?: string;
          messageId?: string;
          addLabels?: string[];
          removeLabels?: string[];
          confirmed?: boolean;
        };
        const action = body.action;

        if (action === "draft" || action === "send" || action === "reply") {
          if ((action === "send" || action === "reply") && body.confirmed !== true) {
            return Response.json(
              { error: "Sending email requires explicit confirmation." },
              { status: 400 },
            );
          }
          if ((body.body?.length || 0) > 100_000) {
            return Response.json(
              { error: "Email body exceeds the allowed length." },
              { status: 400 },
            );
          }
          let to = body.to?.trim() || "";
          let subject = body.subject?.trim() || "";
          let threadId: string | undefined;
          const replyHeaders: string[] = [];

          if (action === "reply") {
            if (!body.messageId) {
              return Response.json(
                { error: "A message ID is required to reply." },
                { status: 400 },
              );
            }
            const originalResponse = await fetch(
              gmailUrl(`messages/${encodeURIComponent(body.messageId)}?format=full`),
              { headers: { Authorization: `Bearer ${tokens.access_token}` } },
            );
            if (!originalResponse.ok) {
              return Response.json(
                { error: "Could not load the message to reply to." },
                { status: 502 },
              );
            }
            const original = (await originalResponse.json()) as {
              threadId?: string;
              payload?: { headers?: Array<{ name: string; value: string }> };
            };
            const originalHeaders = original.payload?.headers;
            to = getEmailAddress(
              getHeader(originalHeaders, "Reply-To") || getHeader(originalHeaders, "From"),
            );
            const originalSubject = getHeader(originalHeaders, "Subject");
            subject = /^re:/i.test(originalSubject) ? originalSubject : `Re: ${originalSubject}`;
            threadId = original.threadId;
            const originalMessageId = getHeader(originalHeaders, "Message-ID").match(
              /^<[^<>\r\n]+>$/,
            )?.[0];
            const references = getHeader(originalHeaders, "References").match(/<[^<>\s]+>/g) || [];
            if (originalMessageId) replyHeaders.push(`In-Reply-To: ${originalMessageId}`);
            if (references.length > 0 || originalMessageId) {
              replyHeaders.push(
                `References: ${[...references, originalMessageId].filter(Boolean).join(" ")}`,
              );
            }
          }

          if (
            !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to) ||
            !subject ||
            /[\r\n]/.test(subject) ||
            subject.length > 200
          ) {
            return Response.json(
              { error: "Enter a valid recipient and subject. Subject length limits apply." },
              { status: 400 },
            );
          }
          const raw = [
            `To: ${to}`,
            `Subject: ${subject}`,
            "Content-Type: text/plain; charset=utf-8",
            ...replyHeaders,
            "",
            body.body || "",
          ].join("\r\n");
          const encoded = encodeRawMessage(raw);
          const isSend = action === "send" || action === "reply";
          const response = await fetch(gmailUrl(isSend ? "messages/send" : "drafts"), {
            method: "POST",
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(
              isSend
                ? { raw: encoded, ...(threadId ? { threadId } : {}) }
                : { message: { raw: encoded } },
            ),
          });
          if (!response.ok)
            return Response.json({ error: `Gmail ${action} failed.` }, { status: 502 });
          return Response.json({ ok: true, to, subject, result: await response.json() });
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
