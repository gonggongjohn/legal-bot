"use client";

import React from "react";
import ChatApp from "./chat-app";
import { AuthProvider, useAuth, authEnabled } from "@/providers/Auth";
import { Button } from "@/components/ui/button";
import { LangGraphLogoSVG } from "@/components/icons/langgraph";

/**
 * Auth gate.
 *
 * The original page was an async Server Component that called
 * auth0.getSession() and redirect()-ed on the server. A static export has no
 * server, so the gate runs in the browser instead.
 *
 * NOTE: this is a UX gate, not a security boundary. The real enforcement is
 * the LangGraph server validating the Auth0 JWT on every request.
 */
function Gate() {
  const { isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center p-4">
        <div className="animate-in fade-in-0 zoom-in-95 bg-background flex w-full max-w-md flex-col items-start gap-4 rounded-lg border p-8 shadow-lg">
          <LangGraphLogoSVG className="h-7" />
          <h1 className="text-xl font-semibold tracking-tight">
            Sign in to continue
          </h1>
          <p className="text-muted-foreground text-sm">
            You need to sign in before you can start chatting.
          </p>
          <Button
            onClick={login}
            size="lg"
            className="mt-2"
          >
            Log in
          </Button>
        </div>
      </div>
    );
  }

  return <ChatApp />;
}

export default function Page(): React.ReactNode {
  return (
    <AuthProvider>
      {authEnabled ? <Gate /> : <ChatApp />}
    </AuthProvider>
  );
}
