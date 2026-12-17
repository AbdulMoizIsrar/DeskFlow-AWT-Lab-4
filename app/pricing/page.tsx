import Link from "next/link";
import { base } from "../server";
export const revalidate = 120;
export default async function Pricing() {
  const r = await fetch(base + "plans", { next: { revalidate: 120 } });
  if (!r.ok) throw Error("Pricing unavailable");
  return (
    <>
      <small>PLANS / MONTHLY</small>
      <h1>Choose your workspace</h1>
      <div className="grid gap-5 md:grid-cols-3">
        {(await r.json()).map(
          (p: { name: string; price: string; feature: string }) => (
            <article className="panel" key={p.name}>
              <h2>{p.name}</h2>
              <h1>{p.price}</h1>
              <p>{p.feature}</p>
              <Link className="btn" href="/register">
                Get started →
              </Link>
            </article>
          ),
        )}
      </div>
    </>
  );
}
