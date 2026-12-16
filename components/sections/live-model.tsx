import { Simulator } from "@/components/simulator/simulator";

export function LiveModel() {
  return (
    <section id="live-model" aria-labelledby="live-model-title" className="page-width pb-20 md:pb-28">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
        <h2 id="live-model-title" className="type-title">
          Try to break it
        </h2>
        <p className="max-w-[38rem] text-muted-foreground">
          A model of the trading service I built, using the rules in its code.{" "}
          <a href="#trading-service" className="text-link text-foreground">
            How it&rsquo;s built
          </a>
        </p>
      </div>
      <Simulator />
      <p className="type-small mt-3 text-muted-foreground">
        Prices and orders are made up. The clock runs six times faster than real life, and orders are
        slowed down so you can follow them.
      </p>
    </section>
  );
}
