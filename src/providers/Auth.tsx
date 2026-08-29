"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
} from "react";
import {
  Auth0Provider,
  useAuth0,
  type AppState,
} from "@auth0/auth0-react";

/**
 * Client-side authentication.
 *
 * The original app used @auth0/nextjs-auth0, which keeps the session in an
 * encrypted server-side cookie and needs Next.js middleware + route handlers.
 * Neither exists on a static host, so this uses the Auth0 SPA SDK instead:
 * the Authorization Code + PKCE flow runs entirely in the browser and the
 * access token is held in memory by the SDK.
 *
 * If AUTH is not configured (no domain/clientId), the whole layer becomes a
 * no-op pass-through so the app still runs against an unauthenticated
 * LangGraph server (e.g. a local dev graph).
 */

const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN ?? "";
const clientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID ?? "";
const audience = process.env.NEXT_PUBLIC_AUTH0_AUDIENCE ?? "";

export const authEnabled = Boolean(domain && clientId);

interface AuthContextValue {
  /** Current access token, or null when auth is disabled / not yet loaded. */
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  user: Record<string, unknown> | undefined;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Bridges the Auth0 SPA SDK into a stable context and keeps a token cached. */
function AuthBridge({ children }: { children: ReactNode }) {
  const {
    isLoading,
    isAuthenticated,
    user,
    getAccessTokenSilently,
    loginWithRedirect,
    logout: auth0Logout,
  } = useAuth0();

  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Pull a token as soon as we're authenticated, and refresh it periodically.
  // getAccessTokenSilently caches internally and uses the refresh token, so
  // this is cheap.
  useEffect(() => {
    if (!isAuthenticated) {
      setAccessToken(null);
      return;
    }

    let cancelled = false;

    const refresh = async () => {
      try {
        const token = await getAccessTokenSilently(
          audience
            ? { authorizationParams: { audience } }
            : undefined,
        );
        if (!cancelled) setAccessToken(token);
      } catch (e) {
        console.error("Failed to get access token", e);
        if (!cancelled) setAccessToken(null);
      }
    };

    void refresh();
    // Re-check every 5 minutes so long chat sessions don't expire mid-stream.
    const interval = setInterval(refresh, 5 * 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isAuthenticated, getAccessTokenSilently]);

  const login = useCallback(() => {
    void loginWithRedirect({
      appState: { returnTo: window.location.pathname + window.location.search },
    });
  }, [loginWithRedirect]);

  const logout = useCallback(() => {
    void auth0Logout({
      logoutParams: { returnTo: window.location.origin },
    });
  }, [auth0Logout]);

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        isLoading,
        isAuthenticated,
        user: user as Record<string, unknown> | undefined,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** No-op provider used when Auth0 env vars are absent. */
function AuthDisabled({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider
      value={{
        accessToken: null,
        isLoading: false,
        isAuthenticated: true,
        user: undefined,
        login: () => {},
        logout: () => {},
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!authEnabled) {
    return <AuthDisabled>{children}</AuthDisabled>;
  }

  const onRedirectCallback = (appState?: AppState) => {
    // Restore the pre-login URL without a full page reload.
    const returnTo = appState?.returnTo ?? "/";
    window.history.replaceState({}, document.title, returnTo);
  };

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      onRedirectCallback={onRedirectCallback}
      authorizationParams={{
        redirect_uri:
          typeof window !== "undefined" ? window.location.origin : undefined,
        scope: "openid profile email",
        ...(audience ? { audience } : {}),
      }}
      // Persist the session across reloads and hard refreshes, which matters
      // because a static site has no server cookie to fall back on.
      cacheLocation="localstorage"
      useRefreshTokens
    >
      <AuthBridge>{children}</AuthBridge>
    </Auth0Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
