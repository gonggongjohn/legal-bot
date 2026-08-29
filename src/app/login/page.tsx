"use client";

import { useEffect } from "react";

/**
 * The old /auth/login route was served by Auth0's Next.js middleware, which
 * does not exist in a static export. Login is now triggered client-side from
 * the root page, so this route just bounces back there.
 */
export default function LoginPage() {
  useEffect(() => {
    window.location.replace("/");
  }, []);

  return null;
}
