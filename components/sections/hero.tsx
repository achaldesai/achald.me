import { LinkButton } from "@/components/link-button";
import { profile } from "@/lib/data";

export function Hero() {
  return (
    <section id="top" className="page-width pt-10 pb-10 md:pt-14 md:pb-12">
      <h1 className="type-display md:text-balance">{profile.headline}</h1>
      <div className="mt-6 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
        <p className="max-w-[46rem] text-[1.1875rem] leading-[1.5] md:text-[1.25rem]">
          {profile.positioning}
        </p>
        <div className="flex flex-wrap gap-3">
          <LinkButton href={profile.resumeUrl} download>
            Download resume
          </LinkButton>
          <LinkButton href={`mailto:${profile.email}`} variant="outline">
            Email me
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
