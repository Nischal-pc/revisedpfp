/**
 * better-auth Client
 *
 * Client-side auth utilities for sign in, sign up, and session management.
 * Use this in client components to authenticate users.
 */

import { createAuthClient } from "better-auth/react";

const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const { signIn, signOut, signUp, useSession } = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: "include", // Include cookies in requests
  },
});
