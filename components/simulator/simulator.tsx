"use client";

import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { TradingSimulator, type Snapshot, type StatusKey, type Token } from "@/lib/simulator";
import { tradingSources } from "@/lib/data";
import { cn } from "@/lib/utils";
import { Board, getReadouts } from "./board";
import { TALL, WIDE } from "./geometry";

type Status = { title: string; body: string; source: string; file: string };

const STATUS: Record<StatusKey, Status> = {
  clear: {
    title: "All clear",
    body: "Prices come in, the strategy decides, the risk check approves and the broker fills the order. Go on, break something.",
    source: tradingSources.engine,
    file: "TradingEngine.ts",
  },
  "feed-quiet": {
    title: "The price feed has gone quiet",
    body: "The connection looks fine, but no prices are arriving. If the newest one gets older than 30 seconds, trading stops.",
    source: tradingSources.feedHealth,
    file: "FeedHealthMonitor.ts",
  },
  "feed-halted": {
    title: "Trading stopped itself",
    body: "Acting on old prices is worse than not acting. Nothing trades until fresh prices arrive, and that includes stop-losses, because they need a price too.",
    source: tradingSources.feedHealth,
    file: "FeedHealthMonitor.ts",
  },
  "feed-back": {
    title: "Prices are back",
    body: "The next health check sees fresh prices and switches trading back on. If someone had pressed STOP, it would stay off.",
    source: tradingSources.feedHealth,
    file: "FeedHealthMonitor.ts",
  },
  "broker-down": {
    title: "No broker, no decisions",
    body: "If the service can't log in to the broker, the strategy isn't even asked for an order. Nothing waits in line to go through later at an old price.",
    source: tradingSources.engine,
    file: "TradingEngine.ts",
  },
  "broker-down-stop": {
    title: "The stop-loss can't get through",
    body: "The sell didn't go through, so the stop-loss stays armed. It tries again every 10 seconds while the price is below the stop.",
    source: tradingSources.stopLoss,
    file: "StopLossMonitor.ts",
  },
  "loss-limit": {
    title: "Too much lost today",
    body: "The risk check refuses every ordinary order until midnight, even the strategy's own sells. Stop-losses still get through, because a loss limit must never trap you in a losing position. Crash the price to see it.",
    source: tradingSources.risk,
    file: "RiskManager.ts",
  },
  "loss-limit-flat": {
    title: "Out of the market",
    body: "The stop-loss sold everything, and the risk check refuses new orders until midnight. Start a new day to trade again.",
    source: tradingSources.risk,
    file: "RiskManager.ts",
  },
  "stop-fired": {
    title: "The stop-loss fired",
    body: "The price fell more than 3% below what the shares cost. The risk check lets this sell order through even when the loss limit is on.",
    source: tradingSources.stopLoss,
    file: "StopLossMonitor.ts",
  },
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function watchReducedMotion(notify: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function useReducedMotion() {
  return useSyncExternalStore(
    watchReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

/** For reduced motion: orders appear at each station in turn and never slide. */
const withoutTravel = (tokens: Token[]) =>
  tokens
    .filter((token) => token.kind !== "price")
    .map((token) => ({ ...token, position: Math.floor(token.position) }));

export function Simulator() {
  const [simulator, setSimulator] = useState(() => new TradingSimulator());
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const reducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const drawers = useRef(new Set<(tokens: Token[]) => void>());

  const snapshot = useSyncExternalStore(
    simulator.subscribe,
    simulator.getSnapshot,
    simulator.getSnapshot,
  );

  const onFrame = useCallback((draw: (tokens: Token[]) => void) => {
    const registered = drawers.current;
    registered.add(draw);
    return () => {
      registered.delete(draw);
    };
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  // Runs only while on screen and not paused.
  useEffect(() => {
    if (paused || !visible) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      simulator.step(Math.min(0.1, Math.max(0, (now - last) / 1000)));
      last = now;
      for (const draw of drawers.current) draw(reducedMotion ? withoutTravel(simulator.tokens) : simulator.tokens);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [simulator, paused, visible, reducedMotion]);

  // Any fault is worth watching, so using a control also un-pauses.
  const act = (change: () => void) => () => {
    change();
    setPaused(false);
  };

  const { feedUp, brokerUp, limitHit } = snapshot;

  return (
    <div
      ref={panelRef}
      className="grid rounded-[0.375rem] border-2 border-border bg-panel lg:grid-cols-[1.15fr_1fr] bg-[linear-gradient(var(--panel-line)_1px,transparent_1px),linear-gradient(90deg,var(--panel-line)_1px,transparent_1px)] bg-[size:2.75rem_2.75rem] bg-[position:-1px_-1px]"
    >
      <div className="grid grid-cols-2 gap-2.5 p-3 sm:p-5 lg:order-first lg:col-span-2 lg:flex lg:flex-wrap lg:gap-3">
        <Control broken={!feedUp} onClick={act(() => simulator.setFeed(!feedUp))}>
          {feedUp ? "Cut the price feed" : "Restore the feed"}
        </Control>
        <Control broken={!brokerUp} onClick={act(() => simulator.setBroker(!brokerUp))}>
          {brokerUp ? "Cut off the broker" : "Restore the broker"}
        </Control>
        <Control
          broken={limitHit}
          onClick={act(() => (limitHit ? simulator.startNewDay() : simulator.loseToday()))}
        >
          {limitHit ? "Start a new day" : "Lose ₹5,000 today"}
        </Control>
        <Control onClick={act(() => simulator.crashPrice())}>Crash the price</Control>
        <div className="col-span-2 flex gap-2.5 lg:ml-auto lg:gap-3">
          <PlainControl onClick={() => setPaused(!paused)}>
            {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
            {paused ? "Play" : "Pause"}
          </PlainControl>
          <PlainControl onClick={act(() => setSimulator(new TradingSimulator()))}>Reset</PlainControl>
        </div>
      </div>

      {/* On small screens the explanation sits right under the buttons. */}
      <StatusText snapshot={snapshot} />
      <div className="px-3 pt-5 pb-5 sm:px-5 lg:order-first lg:col-span-2 lg:pt-6">
        <dl className="sr-only">
          {Object.values(getReadouts(snapshot)).map(({ name, value }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Board layout={WIDE} snapshot={snapshot} onFrame={onFrame} className="hidden lg:block" />
        <Board layout={TALL} snapshot={snapshot} onFrame={onFrame} className="mx-auto max-w-[26rem] lg:hidden" />
      </div>

      <EventLog snapshot={snapshot} />
    </div>
  );
}

function StatusText({ snapshot }: { snapshot: Snapshot }) {
  const { title, body, source, file } = STATUS[snapshot.status];
  return (
    <div className="min-h-[14.5rem] border-y-2 border-border bg-panel p-5 sm:min-h-[11.5rem] sm:p-6 lg:border-b-0">
      <div aria-live="polite">
        <h3 className="type-heading">{title}</h3>
        <p className="mt-2 max-w-[34rem]">{body}</p>
      </div>
      <p className="type-small mt-3 text-muted-foreground">
        The rule is in{" "}
        <a href={source} className="text-link text-foreground">
          {file}
        </a>
      </p>
    </div>
  );
}

function EventLog({ snapshot }: { snapshot: Snapshot }) {
  return (
    <div className="border-t-2 border-border bg-panel p-5 sm:p-6 lg:border-l-2">
      <h3 className="sr-only">Event log</h3>
      <ol className="type-small type-board grid h-[10.5rem] content-start gap-1.5 overflow-hidden sm:h-[8.75rem]">
        {snapshot.log.map((entry) => (
          <li key={entry.id} className="flex gap-3">
            <span className="shrink-0 text-muted-foreground">{entry.time}</span>
            <span className={cn(entry.tone === "bad" && "font-semibold text-stop", entry.tone === "good" && "text-clear")}>
              {entry.text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const controlBase =
  "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[0.25rem] border-2 px-3 py-1.5 text-left text-base leading-[1.15] lg:px-3.5 lg:text-[1.0625rem] font-semibold font-stretch-[94%] transition-[background-color,border-color,translate] duration-150 active:translate-y-px [&_svg]:size-4 [&_svg]:shrink-0";

/** A fault switch. The lamp shows whether that part is currently broken. */
function Control({
  broken = false,
  onClick,
  children,
}: {
  broken?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        controlBase,
        "min-h-[3.375rem] bg-background hover:border-foreground lg:min-h-11",
        broken ? "border-stop" : "border-input",
      )}
    >
      <span
        aria-hidden
        className={cn("size-2.5 shrink-0 rounded-full transition-colors", broken ? "bg-stop" : "bg-(--lamp-off)")}
      />
      {children}
    </button>
  );
}

function PlainControl({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(controlBase, "border-transparent bg-panel text-muted-foreground hover:text-foreground")}
    >
      {children}
    </button>
  );
}
