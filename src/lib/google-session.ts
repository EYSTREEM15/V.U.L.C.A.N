export type GoogleTokens = {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
};

function getSessionSecret() {
  const secret = process.env["GOOGLE_SESSION_SECRET"];
  if (!secret) throw new Error("GOOGLE_SESSION_SECRET is not configured.");
  return secret;
}

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function getEncryptionKey() {
  const secretBytes = new TextEncoder().encode(getSessionSecret());
  const digest = await crypto.subtle.digest("SHA-256", secretBytes);
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptGoogleTokens(tokens: GoogleTokens) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await getEncryptionKey();
  const plaintext = new TextEncoder().encode(JSON.stringify(tokens));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return `v1.${toBase64Url(iv)}.${toBase64Url(new Uint8Array(ciphertext))}`;
}

export async function getGoogleTokens(request: Request): Promise<GoogleTokens | null> {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)vulcan_google=([^;]+)/);
  if (!match) return null;
  try {
    const cookieValue = match[1];
    if (!cookieValue) return null;
    const [version, ivPart, ciphertextPart] = decodeURIComponent(cookieValue).split(".");
    if (version !== "v1" || !ivPart || !ciphertextPart) return null;
    const key = await getEncryptionKey();
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64Url(ivPart) },
      key,
      fromBase64Url(ciphertextPart),
    );
    return JSON.parse(new TextDecoder().decode(plaintext)) as GoogleTokens;
  } catch {
    return null;
  }
}

export function cookieSecurity(request: Request) {
  return new URL(request.url).protocol === "https:" ? " Secure;" : "";
}
