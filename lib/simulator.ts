// A small model of github.com/achaldesai/algo-trade-app, used by the hero.
//
// The rules were checked against the code at the commit pinned in lib/data.ts:
//   - FeedHealthMonitor: checks every 10s, stops trading once the newest price
//     is more than 30s old, restarts it when prices return.
//   - ZerodhaBroker.placeOrder: with no session, every order is refused at once.
//   - RiskManager: while its circuit breaker is on, rejects everything except
//     stop-loss and panic-sell orders. Visitors trip it by hand here, because
//     the service doesn't feed it the day's losses yet. Don't claim it does.
//   - StopLossMonitor: a fixed stop 3% below the average buy price. If the
//     order is refused, the stop stays and fires again on the next price below it.
//
// Prices and orders are made up. Nothing here touches React or the DOM.

export const RULES = {
  staleAfterSeconds: 30,
  checkEverySeconds: 10,
  stopLossPercent: 3,
} as const;

/** Simulated seconds per real second. */
export const CLOCK_SPEED = 6;

const ORDER_SIZE = 10;
const TICK_EVERY = 1; // real seconds
const SIGNAL_EVERY = 2.8; // real seconds
const LEG_SECONDS = 0.85;
const FADE_SECONDS = 1.4;
const SESSION_START = 10 * 3600 + 15 * 60; // 10:15:00

/**
 * Both tracks are a list of nodes, and a token's position is a float index
 * into that list (1.5 is halfway between nodes 1 and 2). The board maps this
 * to coordinates, so one engine drives the wide and the tall layout.
 */
export const TRACKS = {
  main: ["feed", "strategy", "risk", "gate", "broker", "ledger"],
  loop: ["feed", "stop", "gate", "broker", "ledger"],
} as const;

export type TrackName = keyof typeof TRACKS;
export type NodeName = (typeof TRACKS)[TrackName][number];

export type Tone = "info" | "good" | "bad";
export type LogEntry = { id: number; time: string; text: string; tone: Tone };

export type Token = {
  id: number;
  kind: "price" | "order" | "stop-loss";
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  track: TrackName;
  position: number;
  /** Seconds left before a rejected token disappears. Null while moving. */
  fade: number | null;
};

export type StatusKey =
  | "clear"
  | "feed-quiet"
  | "feed-halted"
  | "feed-back"
  | "broker-down"
  | "broker-down-stop"
  | "loss-limit"
  | "loss-limit-flat"
  | "stop-fired";

export type Snapshot = {
  price: number;
  secondsSincePrice: number;
  feedUp: boolean;
  brokerUp: boolean;
  tradingOn: boolean;
  limitHit: boolean;
  shares: number;
  stopPrice: number | null;
  status: StatusKey;
  log: LogEntry[];
};

const rupees = (n: number) =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export class TradingSimulator {
  tokens: Token[] = [];

  private real = 0;
  private lastPriceAt = 0;
  private nextTickAt = 0.4;
  private nextSignalAt = 1.2;
  private nextCheckAt = RULES.checkEverySeconds / CLOCK_SPEED;
  private nextId = 1;

  private marketPrice = 1400; // what the market is doing
  private anchor = 1400; // the level it wanders around
  private price = 1400; // the last price the system has seen
  private feedUp = true;
  private brokerUp = true;
  private tradingOn = true;
  private limitHit = false;
  private shares = 20;
  private averageEntry = 1400;
  private stopPrice: number | null = 1358;
  private stopFiredAt = -Infinity;
  private stopFailed = false;

  private log: LogEntry[] = [];
  private listeners = new Set<() => void>();
  private snapshot: Snapshot;
  private lastShownAge = 0;

  constructor() {
    this.write("Trading on. Holding 20 shares.", "info");
    this.snapshot = this.build();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  // Controls

  setFeed(up: boolean) {
    if (up === this.feedUp) return;
    this.feedUp = up;
    if (up) {
      this.nextTickAt = this.real;
      this.write("Price feed reconnected", "good");
    } else {
      this.write("Price feed has gone silent", "bad");
    }
    this.publish();
  }

  setBroker(up: boolean) {
    if (up === this.brokerUp) return;
    this.brokerUp = up;
    if (up) {
      this.stopFailed = false;
      this.write("Broker reconnected", "good");
    } else {
      this.write("Broker connection lost", "bad");
    }
    this.publish();
  }

  setLossLimit(hit: boolean) {
    if (hit === this.limitHit) return;
    this.limitHit = hit;
    if (hit) this.write("Loss limit tripped, circuit breaker on", "bad");
    else this.write("Loss limit reset", "good");
    this.publish();
  }

  crashPrice() {
    // Always far enough to go through the stop.
    this.marketPrice = Math.min(this.marketPrice * 0.94, (this.stopPrice ?? Infinity) * 0.985);
    this.anchor = this.marketPrice;
    if (!this.feedUp) {
      this.write("The market fell, but no prices are arriving", "bad");
    } else {
      this.nextTickAt = this.real;
      if (this.shares === 0) this.write("The market fell. No shares held, nothing to sell", "info");
    }
    this.publish();
  }

  // Clock

  /** Advance by `dt` real seconds. */
  step(dt: number) {
    this.real += dt;
    let changed = false;

    if (this.feedUp && this.real >= this.nextTickAt) {
      this.emitPrice();
      changed = true;
    }
    if (this.real >= this.nextCheckAt) {
      this.nextCheckAt = this.real + RULES.checkEverySeconds / CLOCK_SPEED;
      changed = this.checkFeed() || changed;
    }
    changed = this.moveTokens(dt) || changed;

    // The board only shows the age of the last price while the feed is down.
    const age = Math.floor(this.secondsSincePrice());
    if (!this.feedUp && age !== this.lastShownAge) {
      this.lastShownAge = age;
      changed = true;
    }
    if (changed) this.publish();
  }

  private secondsSincePrice() {
    return (this.real - this.lastPriceAt) * CLOCK_SPEED;
  }

  private emitPrice() {
    this.nextTickAt = this.real + TICK_EVERY;
    this.anchor += (1400 - this.anchor) * 0.004;
    this.marketPrice += (this.anchor - this.marketPrice) * 0.05 + (Math.random() - 0.5) * 5;
    this.price = this.marketPrice;
    this.lastPriceAt = this.real;
    for (const track of ["main", "loop"] as const) {
      this.tokens.push(this.token("price", "BUY", 0, track, 0));
    }
  }

  /** FeedHealthMonitor.check() */
  private checkFeed() {
    const stale = this.secondsSincePrice() > RULES.staleAfterSeconds;
    if (stale && this.tradingOn) {
      this.tradingOn = false;
      this.write(
        `No market ticks for ${Math.round(this.secondsSincePrice())}s, trading halted`,
        "bad",
      );
      return true;
    }
    if (!stale && !this.tradingOn) {
      this.tradingOn = true;
      this.write("Feed recovered, trading auto-resumed", "good");
      return true;
    }
    return false;
  }

  private moveTokens(dt: number) {
    let changed = false;
    for (const token of [...this.tokens]) {
      if (token.fade !== null) {
        token.fade -= dt;
        if (token.fade <= 0) this.remove(token);
        continue;
      }
      const before = Math.floor(token.position);
      token.position += dt / LEG_SECONDS;
      const after = Math.floor(token.position);
      if (after > before) {
        this.arrive(token, TRACKS[token.track][after]);
        changed = true;
      }
    }
    return changed;
  }

  private arrive(token: Token, node: NodeName) {
    if (token.kind === "price") {
      this.remove(token);
      if (node === "strategy") this.evaluateStrategy();
      if (node === "stop") this.checkStop(token.price);
      return;
    }
    if (node === "risk" && this.limitHit) {
      this.reject(token);
      this.write(`${token.side} ${token.quantity} rejected: circuit breaker active`, "bad");
    } else if ((node === "gate" || node === "broker") && !this.brokerUp) {
      this.reject(token);
      if (token.kind === "stop-loss") {
        if (!this.stopFailed) {
          this.write("Stop-loss order refused, stop stays armed", "bad");
        }
        this.stopFailed = true;
      } else {
        this.write(`${token.side} ${token.quantity} refused: no broker session`, "bad");
      }
    } else if (node === "ledger") {
      this.remove(token);
      this.record(token);
    }
  }

  /** TradingEngine.evaluate() */
  private evaluateStrategy() {
    if (!this.tradingOn || this.real < this.nextSignalAt) return;
    this.nextSignalAt = this.real + SIGNAL_EVERY;
    const inFlight = this.tokens.some((t) => t.kind === "stop-loss");
    if (inFlight) return;
    // Never sells out, so there is always a position for the stop-loss to protect.
    const side =
      this.shares >= 40 || (this.shares >= 30 && Math.random() < 0.5)
        ? "SELL"
        : "BUY";
    this.tokens.push(this.token("order", side, ORDER_SIZE, "main", 1));
  }

  /** StopLossMonitor.processTickForSymbol() */
  private checkStop(price: number) {
    if (this.stopPrice === null || this.shares === 0) return;
    if (price > this.stopPrice) return;
    if (this.tokens.some((t) => t.kind === "stop-loss" && t.fade === null)) return;
    if (!this.stopFailed) {
      this.write(`Stop-loss triggered at ${rupees(price)}, selling ${this.shares}`, "bad");
    }
    this.stopFiredAt = this.real;
    this.tokens.push(this.token("stop-loss", "SELL", this.shares, "loop", 1));
  }

  private record(token: Token) {
    let quantity = token.quantity;
    if (token.side === "BUY") {
      const cost = this.averageEntry * this.shares + token.price * token.quantity;
      this.shares += token.quantity;
      this.averageEntry = cost / this.shares;
      this.stopPrice = this.averageEntry * (1 - RULES.stopLossPercent / 100);
    } else {
      quantity = Math.min(token.quantity, this.shares);
      if (quantity === 0) {
        this.write(`SELL ${token.quantity} dropped: no shares left`, "info");
        return;
      }
      this.shares -= quantity;
      if (this.shares === 0) this.stopPrice = null;
      if (token.kind === "stop-loss") this.stopFailed = false;
    }
    const label = token.kind === "stop-loss" ? "Stop-loss filled" : "Filled";
    this.write(`${label}: ${token.side} ${quantity} at ${rupees(this.price)}`, "good");
  }

  // Plumbing

  private token(
    kind: Token["kind"],
    side: Token["side"],
    quantity: number,
    track: TrackName,
    position: number,
  ): Token {
    return { id: this.nextId++, kind, side, quantity, price: this.price, track, position, fade: null };
  }

  private reject(token: Token) {
    token.position = Math.floor(token.position);
    token.fade = FADE_SECONDS;
  }

  private remove(token: Token) {
    this.tokens = this.tokens.filter((t) => t !== token);
  }

  private write(text: string, tone: Tone) {
    const total = Math.floor(SESSION_START + this.real * CLOCK_SPEED);
    const time = [total / 3600, (total % 3600) / 60, total % 60]
      .map((n) => String(Math.floor(n)).padStart(2, "0"))
      .join(":");
    this.log = [{ id: this.nextId++, time, text, tone }, ...this.log].slice(0, 5);
  }

  private status(): StatusKey {
    if (!this.feedUp) return this.tradingOn ? "feed-quiet" : "feed-halted";
    if (!this.tradingOn) return "feed-back";
    if (!this.brokerUp) return this.stopFailed ? "broker-down-stop" : "broker-down";
    if (this.real - this.stopFiredAt < 9) return "stop-fired";
    if (this.limitHit) return this.shares > 0 ? "loss-limit" : "loss-limit-flat";
    return "clear";
  }

  private build(): Snapshot {
    return {
      price: this.price,
      secondsSincePrice: Math.floor(this.secondsSincePrice()),
      feedUp: this.feedUp,
      brokerUp: this.brokerUp,
      tradingOn: this.tradingOn,
      limitHit: this.limitHit,
      shares: this.shares,
      stopPrice: this.stopPrice,
      status: this.status(),
      log: this.log,
    };
  }

  private publish() {
    this.snapshot = this.build();
    for (const listener of this.listeners) listener();
  }
}
