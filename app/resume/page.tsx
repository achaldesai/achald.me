import type { Metadata } from "next";
import { LinkButton } from "@/components/link-button";
import { PrintButton } from "@/components/print-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { education, experience, interpreter, otherProjects, profile, skillGroups, tradingService } from "@/lib/data";

const title = `Resume of ${profile.name}, ${profile.roleTarget}`;
const description = `${profile.roleTarget} in ${profile.location}. Experience, skills and projects, with a PDF to download.`;
// Set again here because nested metadata replaces the layout's, image included.
const images = [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: profile.headline }];

export const metadata: Metadata = {
  title: "Resume",
  description,
  alternates: { canonical: "/resume" },
  openGraph: { type: "profile", url: "/resume", siteName: profile.name, title, description, images },
  twitter: { card: "summary_large_image", title, description, images },
};

const bare = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const projects = [
  {
    title: "Algorithmic trading service",
    repo: tradingService.repo,
    description:
      "TypeScript backend for trading Indian equities, with live prices over WebSocket, risk limits, automatic stop-losses, backtesting and 490+ passing tests.",
  },
  { title: otherProjects[0].title, repo: otherProjects[0].link, description: otherProjects[0].description },
  { title: interpreter.title, repo: interpreter.repo, description: interpreter.description },
];

export default function ResumePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[54rem] flex-1 px-5 py-12 md:px-10 md:py-16 print:max-w-none print:p-0">
        <div className="mb-12 flex flex-wrap gap-3 print:hidden">
          <LinkButton href={profile.resumeUrl} download>
            Download PDF
          </LinkButton>
          <PrintButton />
        </div>

        <header>
          <h1 className="type-title">{profile.name}</h1>
          <p className="mt-1 text-[1.25rem] print:text-[11.5pt]">
            {profile.roleTarget}, {profile.location}
          </p>
          <ul className="type-small mt-4 flex flex-wrap gap-x-6 gap-y-1 print:mt-2">
            <li>
              <a href={`mailto:${profile.email}`} className="text-link">
                {profile.email}
              </a>
            </li>
            <li>
              <a href={profile.linkedin} className="text-link">
                {bare(profile.linkedin)}
              </a>
            </li>
            <li>
              <a href={profile.github} className="text-link">
                {bare(profile.github)}
              </a>
            </li>
          </ul>
          <p className="mt-6 print:mt-3">{profile.positioning}</p>
        </header>

        <ResumeSection title="Experience">
          {experience.map((job) => (
            <article key={job.company} className="mt-6 first:mt-0 print:mt-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="type-heading">
                  {job.title}, {job.company}
                  {job.formerly && ` (formerly ${job.formerly})`}
                  {job.employer && ` (${job.employer})`}
                </h3>
                <p className="type-small text-muted-foreground">
                  {job.start} to {job.end.toLowerCase() === "present" ? "now" : job.end}
                </p>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-muted-foreground print:mt-1 print:space-y-0.5">
                {job.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </article>
          ))}
        </ResumeSection>

        <ResumeSection title="Skills">
          <dl className="grid gap-2 print:gap-0">
            {skillGroups.map((group) => (
              <div key={group.label} className="grid gap-x-6 sm:grid-cols-[12rem_1fr] print:grid-cols-[10rem_1fr]">
                <dt className="font-semibold">{group.label}</dt>
                <dd>{group.items.map((item) => item.name).join(", ")}</dd>
              </div>
            ))}
          </dl>
        </ResumeSection>

        <ResumeSection title="Projects">
          {projects.map((project) => (
            <article key={project.repo} className="mt-5 first:mt-0 print:mt-1">
              <h3 className="font-semibold">
                <a href={project.repo} className="text-link">
                  {project.title}
                </a>
              </h3>
              <p>{project.description}</p>
            </article>
          ))}
        </ResumeSection>

        <ResumeSection title="Education">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <div>
              <h3 className="inline font-semibold">{education.degree}</h3>, {education.school}
            </div>
            <p className="type-small text-muted-foreground">
              {education.start} to {education.end}
            </p>
          </div>
        </ResumeSection>
      </main>
      <SiteFooter />
    </>
  );
}

function ResumeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 border-t-2 border-border pt-6 print:mt-2.5 print:pt-1.5">
      <h2 className="mb-5 text-[1.625rem] leading-tight font-semibold font-stretch-[110%] print:mb-1 print:text-[12.5pt]">
        {title}
      </h2>
      {children}
    </section>
  );
}
