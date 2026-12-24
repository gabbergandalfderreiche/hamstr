import type { CSSProperties } from "react";

type World = { badge: string; title: string; text: string; cta: string };

type Texts = {
  title: string;
  sub: string;
  defi: World;
  games: World;
  price: World;
  bet: World;
  bot: World;
};

/**
 * "The Hamstr universe": one painted poster per product.
 * Desktop: five panels side by side, the one under the mouse (or with focus) opens up; DeFi is open by default.
 * Phone and tablet: a row to swipe through, every panel shows its text.
 */
export function Universe({ u, appHref, betHref }: { u: Texts; appHref: string; betHref: string }) {
  return (
    <section id="universe" className="overflow-hidden border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="font-display text-3xl font-extrabold md:text-5xl">{u.title}</h2>
        <p className="mt-2 text-muted md:text-lg">{u.sub}</p>

        <div className="uni-frame">
          <ul className="uni-row">
            <Panel art="defi" accent="#f9a33c" world={u.defi} href={appHref} />
            <Panel art="games" accent="#b48bff" world={u.games} href="/games" />
            <Panel art="price" accent="#ff8080" world={u.price} href="https://price.hamstr.online" external />
            <Panel art="bet" accent="#4ade91" world={u.bet} href={betHref} external />
            {/* Not released yet, so there is no link. */}
            <Panel art="bot" accent="#5fd4ff" world={u.bot} />
          </ul>
        </div>
      </div>
    </section>
  );
}

function Panel({
  art,
  accent,
  world,
  href,
  external,
}: {
  art: string;
  accent: string;
  world: World;
  href?: string;
  external?: boolean;
}) {
  const content = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/universe/${art}.webp`} alt="" width={900} height={900} loading="lazy" draggable={false} className="uni-art" />
      <span className="uni-badge">{world.badge}</span>
      <div className="uni-body">
        <h3 className="font-display uni-name">{world.title}</h3>
        <div className="uni-more">
          <div>
            <p className="uni-text">{world.text}</p>
            <span className={href ? "uni-cta" : "uni-cta uni-cta-off"}>
              {world.cta}
              {href && <span aria-hidden>{external ? "↗" : "→"}</span>}
            </span>
          </div>
        </div>
      </div>
    </>
  );
  return (
    <li className="uni-panel" style={{ "--accent": accent } as CSSProperties}>
      {href ? (
        <a href={href} className="uni-link" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {content}
        </a>
      ) : (
        <div className="uni-link">{content}</div>
      )}
    </li>
  );
}
