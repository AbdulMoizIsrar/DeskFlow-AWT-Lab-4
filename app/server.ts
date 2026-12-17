import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { cache } from "react";
export const base =
  (process.env.API_URL || "http://127.0.0.1:4000") + "/api/v1/";
export async function api(path: string, body?: unknown) {
  const r = await fetch(base + path, {
    cache: "no-store",
    headers: {
      cookie: (await cookies()).toString(),
      "Content-Type": "application/json",
    },
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  if (r.status === 401) redirect("/login");
  if (r.status === 404) notFound();
  const data = await r.json();
  if (!r.ok) throw Error(data.error.message);
  return data;
}
export const me = cache(() => api("me"));
