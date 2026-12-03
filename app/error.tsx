"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-3xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-sm text-muted-foreground">Please try again, or call us at 1 (833) 344-3473.</p>
      <button onClick={reset} className="mt-6 border border-border px-4 py-2 text-sm hover:border-primary">
        Try again
      </button>
    </main>
  );
}
