import { Client } from "@langchain/langgraph-sdk";

export function createClient(
  apiUrl: string,
  apiKey: string | undefined,
  authScheme: string | undefined,
  accessToken?: string | null,
) {
  const defaultHeaders: Record<string, string> = {};

  if (authScheme) {
    defaultHeaders["X-Auth-Scheme"] = authScheme;
  }

  // Previously injected server-side by the /api passthrough route. On a static
  // host the browser attaches it directly, so the LangGraph server must accept
  // the Auth0 JWT and allow this origin via CORS.
  if (accessToken) {
    defaultHeaders["Authorization"] = `Bearer ${accessToken}`;
  }

  return new Client({
    apiKey,
    apiUrl,
    ...(Object.keys(defaultHeaders).length > 0 && { defaultHeaders }),
  });
}
