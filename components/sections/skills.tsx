import { skillGroups } from "@/lib/data";

export function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-title" className="page-width py-20 md:py-28">
      <h2 id="skills-title" className="type-title">
        Skills
      </h2>
      <p className="mt-3 text-muted-foreground">My main stack is in bold.</p>
      <dl className="mt-10 grid gap-x-16 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
        {skillGroups.map((group) => (
          <div key={group.label}>
            <dt className="type-small text-muted-foreground">{group.label}</dt>
            <dd className="mt-2">
              <ul className="grid gap-1">
                {group.items.map((item) => (
                  <li key={item.name} className={item.core ? "text-[1.25rem] leading-snug" : ""}>
                    {item.core ? <strong className="font-semibold">{item.name}</strong> : item.name}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
