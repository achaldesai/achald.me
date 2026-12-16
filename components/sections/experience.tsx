import { education, experience } from "@/lib/data";

export function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="bg-panel py-20 md:py-28">
      <div className="page-width">
        <h2 id="experience-title" className="type-title">
          Experience
        </h2>
        {/* The same track as the board, with a station for each job. */}
        <ol className="mt-12">
          {experience.map((job, i) => (
            <li
              key={job.company}
              className="relative grid gap-x-12 gap-y-6 pb-16 pl-10 last:pb-0 lg:grid-cols-[17rem_1fr] lg:pl-14"
            >
              {i < experience.length - 1 && (
                <span aria-hidden className="absolute top-3 bottom-[-0.75rem] left-[0.4375rem] w-2 bg-foreground" />
              )}
              <span aria-hidden className="absolute top-2 left-0 h-[1.125rem] w-[1.375rem] rounded-[3px] border-4 border-foreground bg-panel" />
              <div>
                <h3 className="type-heading text-[1.625rem]">{job.company}</h3>
                <p className="mt-1">{job.title}</p>
                <p className="type-small mt-1 text-muted-foreground">
                  {job.start} to {job.end === "Present" ? "now" : job.end}
                  {job.formerly && <span className="block">Formerly {job.formerly}</span>}
                  {job.employer && <span className="block">{job.employer}</span>}
                  {job.location && <span className="block">{job.location}</span>}
                </p>
              </div>
              <div>
                <p className="max-w-[40rem] text-[1.25rem] leading-snug">{job.summary}</p>
                <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-10">
                  {job.metrics.map((metric) => (
                    <div key={metric.label} className="flex flex-col-reverse justify-end">
                      <dt className="type-small text-muted-foreground">{metric.label}</dt>
                      <dd className="text-[2rem] leading-none font-semibold tracking-tight font-stretch-[112%]">
                        {metric.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <ul className="mt-8 grid max-w-[44rem] gap-4">
                  {job.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-16 grid gap-x-12 gap-y-1 pl-10 lg:grid-cols-[17rem_1fr] lg:pl-14">
          <h3 className="type-heading">Education</h3>
          <div>
            <p>{education.degree}</p>
            <p className="type-small mt-1 text-muted-foreground">
              {education.school}, {education.start} to {education.end}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
