import Link from "next/link";
export default function Home() {
  return (
    <section className="hero">
      <div>
        <small>SUPPORT WORKSPACE</small>
        <h1>
          Every request.
          <br />
          <em>One clear queue.</em>
        </h1>
        <p>
          Track issues, share replies and follow each ticket from its first
          message to resolution.
        </p>
        <nav>
          <Link className="btn" href="/register">
            Create workspace →
          </Link>
          <Link href="/login">Sign in</Link>
        </nav>
      </div>
      <aside>
        <small>THE TICKET JOURNEY</small>
        {[
          "Open a request",
          "Work on the issue",
          "Share a resolution",
          "Close the ticket",
        ].map((s, i) => (
          <div className="step" key={s}>
            <b>0{i + 1}</b>
            {s}
          </div>
        ))}
      </aside>
    </section>
  );
}
