import type { CSSProperties, ReactNode } from "react";
import { Hamster } from "@/components/Hamster";

type Texts = {
  title: string;
  sub: string;
  here: string;
  defi: { title: string; text: string; cta: string; chips: readonly string[] };
  price: { badge: string; title: string; text: string; cta: string; chips: readonly string[] };
  games: { badge: string; title: string; text: string; cta: string; chips: readonly string[] };
  betChips: readonly string[];
};

type Bet = { badge: string; title: string; text: string; note: string; cta: string };

/**
 * "The Hamstr universe": a bento grid with one colour world per product.
 * DeFi is the big tile because it is the main product of this page.
 */
export function Universe({ u, bet, appHref, betHref }: { u: Texts; bet: Bet; appHref: string; betHref: string }) {
  return (
    <section id="universe" className="relative overflow-hidden border-b border-line">
      <div aria-hidden className="uni-backdrop" />
      <div className="relative mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="font-display text-3xl font-extrabold md:text-5xl">
          {u.title.split(" ").slice(0, -1).join(" ")} <span className="uni-title-glow">{u.title.split(" ").slice(-1)}</span>
        </h2>
        <p className="mt-2 text-muted md:text-lg">{u.sub}</p>

        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[auto_auto]">
          {/* DeFi: the big tile */}
          <Tile
            href={appHref}
            accent="var(--btc)"
            className="md:col-span-2 lg:row-span-2"
            badge={u.here}
            title={u.defi.title}
            text={u.defi.text}
            cta={u.defi.cta}
            chips={u.defi.chips}
            big
            art={
              <div className="uni-float relative">
                <Hamster size={170} mood="sparkle" animated sparkles title="" />
                <span className="uni-coin" style={{ left: "-18px", top: "18px", animationDelay: "0s" }}>₿</span>
                <span className="uni-coin" style={{ right: "-10px", top: "-6px", animationDelay: "0.8s" }}>₿</span>
                <span className="uni-coin" style={{ right: "-22px", bottom: "26px", animationDelay: "1.6s" }}>₿</span>
              </div>
            }
          />

          {/* Price comparison */}
          <Tile
            href="https://price.hamstr.online"
            external
            accent="#e5484d"
            className="md:col-span-2"
            badge={u.price.badge}
            title={u.price.title}
            text={u.price.text}
            cta={u.price.cta}
            chips={u.price.chips}
            art={
              <div className="flex items-center gap-3">
                <Hamster size={72} mood="happy" coin={false} title="" />
                <div className="relative h-[72px] w-[96px]">
                  <span className="uni-tag" style={{ left: 0, top: 4, rotate: "-8deg" }}>CHF</span>
                  <span className="uni-tag uni-tag-hot" style={{ left: 30, top: 36, rotate: "6deg" }}>−30 %</span>
                </div>
              </div>
            }
          />

          {/* Games */}
          <Tile
            href="/games"
            accent="#8b5cf6"
            badge={u.games.badge}
            title={u.games.title}
            text={u.games.text}
            cta={u.games.cta}
            chips={u.games.chips}
            arcade
            art={
              <div className="uni-float">
                <Hamster size={72} mood="wink" coin={false} title="" />
              </div>
            }
          />

          {/* P2P Bet */}
          <Tile
            href={betHref}
            external
            accent="#22b866"
            badge={bet.badge}
            title={bet.title}
            text={bet.text}
            note={bet.note}
            cta={bet.cta}
            chips={u.betChips}
            pitch
            art={
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/lion-leap.png" alt="" className="uni-lion h-[84px] w-auto" draggable={false} />
            }
          />
        </div>
      </div>
    </section>
  );
}

function Tile({
  href,
  external,
  accent,
  className = "",
  badge,
  title,
  text,
  note,
  cta,
  chips,
  art,
  big,
  arcade,
  pitch,
}: {
  href: string;
  external?: boolean;
  accent: string;
  className?: string;
  badge: string;
  title: string;
  text: string;
  note?: string;
  cta: string;
  chips: readonly string[];
  art: ReactNode;
  big?: boolean;
  arcade?: boolean;
  pitch?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      style={{ "--accent": accent } as CSSProperties}
      className={`uni-tile group ${arcade ? "uni-arcade" : ""} ${pitch ? "uni-pitch" : ""} ${big ? "p-6 md:p-8" : "p-5"} ${className}`}
    >
      <span className="uni-badge absolute right-4 top-4 z-10">{badge}</span>
      <div className={`flex ${big ? "justify-center py-4 md:py-8" : "pr-24"}`}>
        <div className="shrink-0 transition duration-300 group-hover:-rotate-3 group-hover:scale-110">{art}</div>
      </div>

      <h3 className={`font-display mt-4 font-extrabold leading-tight ${big ? "text-3xl md:text-4xl" : "text-xl"}`}>{title}</h3>
      <p className={`mt-2 text-muted ${big ? "md:text-lg" : "text-sm"}`}>{text}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <span key={c} className="uni-chip">
            {c}
          </span>
        ))}
      </div>

      {note && <p className="mt-3 text-xs text-muted">{note}</p>}

      <span className="mt-auto pt-5">
        <span className={big ? "btn btn-primary" : "uni-cta"}>
          {cta} <span className="inline-block transition group-hover:translate-x-1">{external ? "↗" : "→"}</span>
        </span>
      </span>
    </a>
  );
}
