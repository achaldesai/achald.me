import { LinkButton } from "@/components/link-button";
import { profile } from "@/lib/data";

export function Hero() {
  return (
    <section id="top" className="page-width pt-10 pb-12 md:pt-16 md:pb-14">
      <h1 className="type-display max-w-[17ch]">{profile.headline}</h1>
      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
        <p className="max-w-[42rem] text-[1.25rem] leading-[1.5] md:text-[1.375rem]">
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
