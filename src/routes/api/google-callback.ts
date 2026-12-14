import { createFileRoute } from "@tanstack/react-router";
import { cookieSecurity, encryptGoogleTokens } from "../../lib/google-session";

export const Route = createFileRoute("/api/google-callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const stateCookie = request.headers
          .get("cookie")
          ?.match(/(?:^|;\s*)vulcan_oauth_state=([^;]+)/)?.[1];
        const redirect = (path: string) => Response.redirect(new URL(path, url.origin), 302);
        if (!code || !state || !stateCookie || state !== stateCookie) {
          return redirect("/?gmail=denied");
        }

        const clientId = process.env["GOOGLE_CLIENT_ID"];
        const clientSecret = process.env["GOOGLE_CLIENT_SECRET"];
        const redirectUri = process.env["GOOGLE_REDIRECT_URI"];
        if (!clientId || !clientSecret || !redirectUri || !process.env["GOOGLE_SESSION_SECRET"]) {
          return redirect("/?gmail=configuration-error");
        }

        const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
          }),
        });
        if (!tokenResponse.ok) return redirect("/?gmail=failed");
        const tokens = (await tokenResponse.json()) as {
          access_token: string;
          refresh_token?: string;
          expires_in?: number;
        };
        if (!tokens.access_token) return redirect("/?gmail=failed");

        const cookieValue = await encryptGoogleTokens({
          access_token: tokens.access_token,
          ...(tokens.refresh_token ? { refresh_token: tokens.refresh_token } : {}),
          expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
        });
        const headers = new Headers({
          Location: new URL("/?gmail=connected", url.origin).toString(),
        });
        headers.append(
          "Set-Cookie",
          `vulcan_google=${encodeURIComponent(cookieValue)}; Path=/; HttpOnly;${cookieSecurity(request)} SameSite=Lax; Max-Age=2592000`,
        );
        headers.append(
          "Set-Cookie",
          `vulcan_oauth_state=; Path=/api/google-callback; HttpOnly;${cookieSecurity(request)} SameSite=Lax; Max-Age=0`,
        );
        return new Response(null, {
          status: 302,
          headers,
        });
      },
    },
  },
});
