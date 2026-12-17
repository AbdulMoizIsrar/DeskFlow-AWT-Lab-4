import "./style.css";
import Link from "next/link";
import { Theme } from "./widgets";
export const metadata = { title: "DeskFlow | Support workspace" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <div className="bar">
            <Link className="brand" href="/">
              <b>≋</b> DeskFlow
            </Link>
            <Link href="/pricing">Pricing</Link>
            <Theme />
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
