import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { profile } from "@/lib/data";

const NAV_LINKS = [
  { href: "/#experience", label: "Experience" },
  { href: "/#trading-service", label: "Trading service" },
  { href: "/#interpreter", label: "Interpreter" },
  { href: "/#skills", label: "Skills" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b-2 border-border bg-background print:hidden">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="page-width flex min-h-16 items-center justify-between gap-6">
        <Link href="/" className="shrink-0 text-[1.1875rem] font-semibold font-stretch-[110%]">
          {profile.name}
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 md:gap-6">
          <ul className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="py-2 text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/resume" className="px-2 py-2 font-semibold underline-offset-4 hover:underline">
            Resume
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
