import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/google-auth")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const clientId = process.env["GOOGLE_CLIENT_ID"];
        const redirectUri = process.env["GOOGLE_REDIRECT_URI"];
        if (!clientId || !redirectUri || !process.env["GOOGLE_SESSION_SECRET"]) {
          return Response.json(
            {
              error:
                "Google OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_REDIRECT_URI, and GOOGLE_SESSION_SECRET.",
            },
            { status: 503 },
          );
        }
        const state = crypto.randomUUID();
        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: "code",
          access_type: "offline",
          prompt: "select_account consent",
          state,
          scope: [
            "openid",
            "email",
            "https://www.googleapis.com/auth/gmail.modify",
            "https://www.googleapis.com/auth/gmail.send",
            "https://www.googleapis.com/auth/calendar",
          ].join(" "),
        });
        const response = Response.redirect(
          `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
          302,
        );
        response.headers.append(
          "Set-Cookie",
          `vulcan_oauth_state=${state}; Path=/api/google-callback; HttpOnly;${new URL(request.url).protocol === "https:" ? " Secure;" : ""} SameSite=Lax; Max-Age=600`,
        );
        return response;
      },
    },
  },
});
