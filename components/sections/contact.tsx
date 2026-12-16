import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { profile } from "@/lib/data";

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="bg-panel py-20 md:py-28">
      <div className="page-width">
        <h2 id="contact-title" className="type-title">
          Hiring for a backend role? Email me.
        </h2>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <a
            href={`mailto:${profile.email}`}
            className="text-link text-[clamp(1.375rem,0.9rem+2.2vw,2.25rem)] leading-tight font-semibold"
          >
            {profile.email}
          </a>
          <CopyButton text={profile.email} />
        </div>
        <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
          <li>
            <a href={profile.linkedin} className="text-link">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={profile.github} className="text-link">
              GitHub
            </a>
          </li>
          <li>
            <Link href="/resume" className="text-link">
              Resume
            </Link>
          </li>
          <li>
            <a href="/resume.json" className="text-link">
              Resume as JSON
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
