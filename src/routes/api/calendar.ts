import { createFileRoute } from "@tanstack/react-router";
import { getGoogleTokens } from "../../lib/google-session";

async function getAccessToken(request: Request): Promise<string | null> {
  const tokens = await getGoogleTokens(request);
  if (!tokens) return null;
  if (tokens.expires_at > Date.now()) return tokens.access_token;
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
  const refreshed = (await response.json()) as { access_token: string };
  return refreshed.access_token;
}

export const Route = createFileRoute("/api/calendar")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const accessToken = await getAccessToken(request);
        if (!accessToken)
          return Response.json({ error: "Google account not connected." }, { status: 401 });
        const url = new URL(request.url);
        const timeMin = url.searchParams.get("timeMin") || new Date().toISOString();
        const timeMax =
          url.searchParams.get("timeMax") || new Date(Date.now() + 7 * 86400000).toISOString();
        const calendarUrl = new URL(
          "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        );
        calendarUrl.searchParams.set("timeMin", timeMin);
        calendarUrl.searchParams.set("timeMax", timeMax);
        calendarUrl.searchParams.set("singleEvents", "true");
        calendarUrl.searchParams.set("orderBy", "startTime");
        calendarUrl.searchParams.set("maxResults", "20");
        const response = await fetch(calendarUrl, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok)
          return Response.json({ error: "Could not read calendar events." }, { status: 502 });
        const data = (await response.json()) as {
          items?: Array<{
            id: string;
            summary?: string;
            start?: { dateTime?: string; date?: string };
            end?: { dateTime?: string; date?: string };
          }>;
        };
        return Response.json({ events: data.items || [] });
      },
      POST: async ({ request }) => {
        const accessToken = await getAccessToken(request);
        if (!accessToken)
          return Response.json({ error: "Google account not connected." }, { status: 401 });
        const body = (await request.json()) as {
          summary?: string;
          start?: string;
          end?: string;
          description?: string;
          confirm?: boolean;
        };
        if (!body.confirm)
          return Response.json({ error: "Calendar confirmation required." }, { status: 400 });
        if (!body.summary || !body.start || !body.end) {
          return Response.json({ error: "Summary, start, and end are required." }, { status: 400 });
        }
        const response = await fetch(
          "https://www.googleapis.com/calendar/v3/calendars/primary/events",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              summary: body.summary,
              description: body.description,
              start: { dateTime: body.start },
              end: { dateTime: body.end },
            }),
          },
        );
        if (!response.ok)
          return Response.json({ error: "Could not create calendar event." }, { status: 502 });
        return Response.json({ ok: true, event: await response.json() });
      },
    },
  },
});
