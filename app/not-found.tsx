import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-width flex-1 py-20 md:py-28">
        <h1 className="type-display md:text-balance">This page doesn&apos;t exist.</h1>
        <p className="mt-6 max-w-[46rem] text-[1.1875rem] leading-[1.5] md:text-[1.25rem]">
          The link may be out of date, or the address may have a typo.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <LinkButton href="/">Go to the homepage</LinkButton>
          <LinkButton href="/resume" variant="outline">
            See my resume
          </LinkButton>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
