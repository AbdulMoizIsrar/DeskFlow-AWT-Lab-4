
import Link from "next/link";
import { base } from "../server";

export const revalidate = 120;

type Plan = {
  name: string;
  price: string;
  feature: string;
};

export default async function Pricing() {
  const r = await fetch(base + "plans", {
    next: { revalidate: 120 },
  } as RequestInit & {
    next: { revalidate: number };
  });

  if (!r.ok) {
    throw new Error("Pricing unavailable");
  }

  const plans: Plan[] = await r.json();

  return (
    <>
      <small>PLANS / MONTHLY</small>
      <h1>Choose your workspace</h1>

      <div className="grid gap-5 md:grid-cols-3">
        {plans.map((p) => (
          <article className="panel" key={p.name}>
            <h2>{p.name}</h2>
            <h1>{p.price}</h1>
            <p>{p.feature}</p>
            <Link className="btn" href="/register">
              Get started →
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}
