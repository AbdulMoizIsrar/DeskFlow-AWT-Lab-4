"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section>
      <h1>Could not load tickets</h1>
      <button onClick={reset}>Try again</button>
    </section>
  );
}
