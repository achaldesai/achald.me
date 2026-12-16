import { Repl } from "@/components/repl";
import { interpreter, otherProjects } from "@/lib/data";

export function Interpreter() {
  return (
    <section id="interpreter" aria-labelledby="interpreter-title" className="bg-panel py-20 md:py-28">
      <div className="page-width grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <h2 id="interpreter-title" className="type-title">
            {interpreter.title}
          </h2>
          <p className="mt-5 max-w-[34rem]">{interpreter.description}</p>
          <p className="mt-4 max-w-[34rem]">{interpreter.demoNote}</p>
          <p className="mt-4">
            <a href={interpreter.repo} className="text-link">
              Read the code
            </a>
          </p>
          <h3 className="type-small mt-10 text-muted-foreground">Also on GitHub</h3>
          <ul className="type-small mt-2 grid max-w-[34rem] gap-3 text-muted-foreground">
            {otherProjects.map((project) => (
              <li key={project.link}>
                <a href={project.link} className="text-link text-foreground">
                  {project.title}
                </a>
                . {project.description}
              </li>
            ))}
          </ul>
        </div>
        <Repl />
      </div>
    </section>
  );
}
