"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icon";
import { signIn } from "@/lib/auth/client";

export default function AdminSignInPage() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInForm />
    </Suspense>
  );
}

function SignInFallback() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <div className="border border-border bg-card p-8 text-center shadow-sm">
        <Icon icon={Loader2} size={24} className="mx-auto animate-spin text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">Loading authentication portal…</p>
      </div>
    </div>
  );
}

/**
 * Where to go after sign-in. Only a path inside the portal on this same site: the raw value is
 * resolved exactly as the browser would resolve it, because "/\\evil.com" and "/\t/evil.com"
 * start with "/" yet the browser treats them as "//evil.com" (an open redirect to a phishing page
 * straight after a genuine login). OWASP A01, CWE-601.
 */
function safeCallback(raw: string): string {
  const fallback = "/portal/admin/dashboard";
  if (!raw || typeof window === "undefined") return fallback;
  try {
    const u = new URL(raw, window.location.origin);
    if (u.origin !== window.location.origin) return fallback;
    if (u.pathname !== "/portal/admin" && !u.pathname.startsWith("/portal/admin/")) return fallback;
    if (u.pathname.startsWith("/portal/admin/signin")) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

function SignInForm() {
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "";
  const callbackUrl = safeCallback(rawCallback);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error: authError } = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (authError) {
        setError(authError.message ?? "Invalid admin email or password.");
        setLoading(false);
        return;
      }

      // A full page load, not router.push + router.refresh. Those start two overlapping client
      // navigations, and the server then redirects a coordinator on to the leads inbox, so the
      // three raced and could leave the screen empty until a manual reload. A real load makes the
      // browser send the new cookie and runs every layout from scratch. `loading` stays true so the
      // button cannot be pressed twice while the page changes.
      window.location.assign(callbackUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please check your credentials.",
      );
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <Link
        href="/portal"
        className="mb-6 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-primary transition-colors"
      >
        <Icon icon={ArrowLeft} size={12} />
        Back to portal
      </Link>

      <div className="border border-border bg-card p-6 shadow-sm md:p-8">
        <div className="flex items-center gap-3 border-b border-border pb-5">
          <span className="flex h-10 w-10 items-center justify-center border border-primary/30 bg-primary/10 text-primary">
            <Icon icon={ShieldCheck} size={20} />
          </span>
          <div>
            <p className="font-display text-xs uppercase tracking-[0.2em] text-accent">
              FPSC · Admin sign in
            </p>
            <h1 className="font-display text-xl font-semibold uppercase tracking-[0.04em] text-foreground">
              Admin Sign In
            </h1>
          </div>
        </div>

        {error && (
          <div className="mt-5 border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive font-medium flex items-start gap-2">
            <Icon icon={Lock} size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email" className="font-display text-xs uppercase tracking-wider">
              Admin Email
            </Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@firecanada.ca"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="font-display text-xs uppercase tracking-wider">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button type="submit" size="lg" className="w-full font-display uppercase tracking-wider" disabled={loading}>
            {loading ? (
              <>
                <Icon icon={Loader2} size={16} className="animate-spin mr-2" />
                Authenticating…
              </>
            ) : (
              "Sign In to Admin Panel"
            )}
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Icon icon={Lock} size={12} className="text-accent" />
            <span>Restricted Administrator Access</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Only authorized Fire Protection Services Canada administrative personnel are permitted to sign in to manage posts, news, and system settings.
          </p>
        </div>
      </div>
    </div>
  );
}
