"use client";
import { useState, useEffect } from "react";
import {
  QueryClientProvider,
  QueryClient,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import Link from "next/link";
export async function request(path: string, method = "GET", body?: unknown) {
  const r = await fetch("/api/v1/" + path, {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error.message);
  return data;
}
export function Theme() {
  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      localStorage.theme === "dark",
    );
  }, []);
  return (
    <button
      className="outlineBtn"
      aria-label="Toggle dark mode"
      onClick={() => {
        localStorage.theme = document.documentElement.classList.toggle("dark")
          ? "dark"
          : "light";
      }}
    >
      ◐ Theme
    </button>
  );
}
export function Workspace({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      {children}
      <button
        className="outlineBtn"
        onClick={async () => {
          await request("auth/logout", "POST");
          location.assign("/login");
        }}
      >
        Sign out
      </button>
    </QueryClientProvider>
  );
}
export function useLive() {
  const client = useQueryClient();
  useEffect(() => {
    const stream = new EventSource("/api/v1/events");
    stream.onopen = stream.onmessage = () => {
      client.invalidateQueries();
    };
    return () => stream.close();
  }, [client]);
}
export function Auth({ register = false }: { register?: boolean }) {
  const [errors, set] = useState<Record<string, string>>({});
  const [busy, wait] = useState(false);
  const fields = {
    ...(register ? { company: "Company", name: "Full name" } : {}),
    email: "Email",
    password: "Password",
  };
  return (
    <section className="auth panel">
      <small>DESKFLOW ACCOUNT</small>
      <h1>{register ? "Create workspace" : "Welcome back"}</h1>
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          const required = z.string().trim().min(1, "Required");
          const schema = z.object({
            email: z.email("Enter a valid email"),
            password: z.string().min(8, "Use at least 8 characters"),
            ...(register ? { company: required, name: required } : {}),
          });
          const result = schema.safeParse(data);
          if (!result.success)
            return set(
              Object.fromEntries(
                result.error.issues.map((i) => [i.path[0], i.message]),
              ),
            );
          wait(true);
          set({});
          try {
            await request(
              "auth/" + (register ? "register" : "login"),
              "POST",
              result.data,
            );
            location.assign("/dashboard");
          } catch (err) {
            set({ server: (err as Error).message });
            wait(false);
          }
        }}
      >
        {Object.entries(fields).map(([k, v]) => (
          <label key={k}>
            {v}
            <input
              name={k}
              type={["email", "password"].includes(k) ? k : "text"}
              aria-invalid={!!errors[k]}
            />
            {errors[k] && <span role="alert">{errors[k]}</span>}
          </label>
        ))}
        {errors.server && <span role="alert">{errors.server}</span>}
        <button disabled={busy}>{register ? "Register" : "Sign in"}</button>
        <Link href={register ? "/login" : "/register"}>
          {register ? "Sign in instead" : "Create a company account →"}
        </Link>
      </form>
    </section>
  );
}
