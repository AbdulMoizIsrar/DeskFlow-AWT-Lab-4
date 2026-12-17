import Link from "next/link";
export default function Denied() {
  return (
    <>
      <h1>403 · Access denied</h1>
      <p>Only administrators can manage users.</p>
      <Link href="/dashboard">Return to dashboard →</Link>
    </>
  );
}
