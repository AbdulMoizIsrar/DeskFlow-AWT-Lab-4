"use server";
import { api } from "../../server";
import { z } from "zod";
export async function createTicket(form: FormData) {
  const parsed = z
    .object({
      title: z.string().trim().min(1).max(120),
      description: z.string().trim().min(1).max(3000),
      priority: z.enum(["low", "medium", "high"]),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return false;
  await api("tickets", parsed.data);
  return true;
}
