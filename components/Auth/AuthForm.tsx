"use client";

import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";

import { login, register } from "@/app/actions/auth";

export const input =
  "w-full rounded-lg border border-gray-3 bg-white px-4 py-3 text-base text-dark outline-none focus:border-brand-neon";
export const button =
  "w-full rounded-full bg-brand-black px-6 py-3 font-bold text-brand-neon disabled:opacity-60";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button className={button} disabled={pending} type="submit">
      {pending ? "Please wait..." : label}
    </button>
  );
}

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const signup = mode === "signup";
  const [state, action] = useFormState(signup ? register : login, {
    error: "",
  });

  return (
    <div className="px-4 pb-20 pt-35 lg:pt-28">
      <form
        action={action}
        className="mx-auto max-w-md space-y-4 rounded-2xl border border-gray-3 bg-white p-6"
      >
        <h1 className="text-2xl font-bold text-dark">
          {signup ? "Create account" : "Sign in"}
        </h1>
        {signup && (
          <input
            required
            aria-label="Full name"
            autoComplete="name"
            className={input}
            name="name"
            placeholder="Full name"
          />
        )}
        <input
          required
          aria-label="Email"
          autoComplete="email"
          className={input}
          name="email"
          placeholder="Email"
          type="email"
        />
        {signup && (
          <input
            aria-label="Phone"
            autoComplete="tel"
            className={input}
            name="phone"
            placeholder="Phone (optional)"
            type="tel"
          />
        )}
        <input
          required
          aria-label="Password"
          autoComplete={signup ? "new-password" : "current-password"}
          className={input}
          minLength={8}
          name="password"
          placeholder="Password"
          type="password"
        />
        {state.error && (
          <p className="text-sm font-semibold text-red" role="alert">
            {state.error}
          </p>
        )}
        <Submit label={signup ? "Create account" : "Sign in"} />
        <p className="text-center text-sm text-dark">
          {signup ? "Already registered? " : "New here? "}
          <Link
            className="font-bold underline"
            href={signup ? "/signin" : "/signup"}
          >
            {signup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </form>
    </div>
  );
}
