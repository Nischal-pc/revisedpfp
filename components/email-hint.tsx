"use client";

import { useState } from "react";
import { emailProblem, suggestEmail } from "@/lib/email-check";

/**
 * Checks an email field when the customer leaves it, before they hit send:
 *  - a real problem (bad shape, throwaway inbox) shows in red;
 *  - a likely typo of a big provider offers "Did you mean jane@gmail.com?" with one click to fix.
 * Works with the forms' uncontrolled inputs; the server repeats the hard checks either way.
 */
export function useEmailHint() {
  const [state, setState] = useState<{ problem: string | null; suggestion: string | null; el: HTMLInputElement | null }>({ problem: null, suggestion: null, el: null });

  const check = (el: HTMLInputElement) => {
    const problem = emailProblem(el.value);
    setState({ problem, suggestion: problem ? null : suggestEmail(el.value), el });
    el.setCustomValidity(problem ?? "");
    return problem;
  };

  const inputProps = {
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => check(e.currentTarget),
    // Clear the red message as soon as they start fixing it; re-check on the next blur.
    onInput: (e: React.FormEvent<HTMLInputElement>) => {
      e.currentTarget.setCustomValidity("");
      if (state.problem || state.suggestion) setState((s) => ({ ...s, problem: null, suggestion: null }));
    },
    "aria-invalid": state.problem ? true : undefined,
  };

  const hint = state.problem ? (
    <p className="mt-1 text-xs text-primary" role="alert">{state.problem}</p>
  ) : state.suggestion ? (
    <p className="mt-1 text-xs text-muted-foreground" role="status">
      Did you mean{" "}
      <button
        type="button"
        className="font-semibold text-foreground underline underline-offset-2"
        onClick={() => {
          if (state.el) state.el.value = state.suggestion!;
          setState((s) => ({ ...s, suggestion: null }));
        }}
      >
        {state.suggestion}
      </button>
      ?
    </p>
  ) : null;

  /** Call on submit with the form's email value; returns the problem (and shows it) or null. */
  const validate = (value: string) => {
    const problem = emailProblem(value);
    setState((s) => ({ ...s, problem, suggestion: null }));
    return problem;
  };

  return { inputProps, hint, validate };
}
