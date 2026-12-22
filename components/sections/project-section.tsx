import { LinkButton } from "@/components/link-button";

type Project = {
  title: string;
  description: string;
  repo: string;
  facts: { label: string; value: string }[];
  decisions: { title: string; body: string; source: string; file: string }[];
};

export function ProjectSection({ id, project }: { id: string; project: Project }) {
  const { title, description, repo, facts, decisions } = project;
  const titleId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={titleId} className="page-width py-20 md:py-28">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 id={titleId} className="type-title">
            {title}
          </h2>
          <p className="mt-5 max-w-[40rem] text-[1.25rem] leading-normal">{description}</p>
          <LinkButton href={repo} variant="outline" className="mt-7">
            Read the code
          </LinkButton>
        </div>
        <dl className="grid content-start gap-5 lg:pt-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="type-small text-muted-foreground">{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <h3 className="type-heading mt-16 text-[1.625rem]">Design decisions</h3>
      <ul className="mt-8 grid gap-x-16 gap-y-12 md:grid-cols-2">
        {decisions.map((decision) => (
          <li key={decision.title}>
            <h4 className="type-heading">{decision.title}</h4>
            <p className="mt-2 max-w-[36rem]">{decision.body}</p>
            <a href={decision.source} className="text-link type-small mt-2 inline-block text-muted-foreground">
              {decision.file}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
