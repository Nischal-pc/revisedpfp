import Image from "next/image";
import { company } from "@/lib/site-data";

/**
 * Hero "video": real photos played as a slow 3D camera reel (each shot drifts, turns and zooms,
 * then crossfades into the next). Pure CSS on transform/opacity, so it costs no video download and
 * stays on the GPU. Only the first photo loads eagerly. Styles: .fx-reel in app/fx-3d.css.
 * The pause button is a CSS-only checkbox (WCAG 2.2.2: moving content longer than 5s can be paused).
 */
// `pos` keeps each photo's subject in frame on every screen shape (object-cover crops the rest).
const shots = [
  { src: company.heroImage, alt: "Fire Protection Services Canada service vans", pos: "62% 55%" },
  { src: "/firecanada/services/fire-pumps.png", alt: "Fire pump in a pump room", pos: "55% 60%" },
  { src: "/firecanada/services/fire-alarm.png", alt: "Fire alarm control panel", pos: "60% 45%" },
  { src: "/firecanada/services/kitchen-suppression.png", alt: "Commercial kitchen with a suppression system", pos: "55% 50%" },
  { src: "/firecanada/services/sprinklers.png", alt: "Sprinkler riser and valves", pos: "50% 40%" },
];

export function HeroReel() {
  return (
    <div className="fx-reel absolute inset-0">
      <input id="fx-reel-pause" type="checkbox" className="peer sr-only" />
      <div className="fx-reel-track absolute inset-0">
        {shots.map((s, i) => (
          <div
            key={s.src}
            className="fx-reel-shot absolute inset-0"
            style={{ "--i": i } as React.CSSProperties}
            aria-hidden={i === 0 ? undefined : true}
          >
            {/* Only the first shot is part of the first impression: it is the LCP element. The rest
                are not seen for 5s+, so they are explicitly de-prioritised and compressed harder -
                otherwise four full-screen photos compete with the hero for bandwidth and delay it. */}
            <Image
              src={s.src}
              alt={i === 0 ? s.alt : ""}
              fill
              priority={i === 0}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              sizes="100vw"
              quality={i === 0 ? 80 : 65}
              style={{ objectPosition: s.pos }}
              className="fx-reel-img object-cover"
            />
          </div>
        ))}
      </div>
      {/* Controls sit at the bottom-left, on the page's content edge, clear of the chat button */}
      <div className="absolute bottom-7 left-[max(1rem,calc((100vw-80rem)/2+1rem))] z-20 flex items-center gap-4 sm:left-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:left-[max(2rem,calc((100vw-80rem)/2+2rem))]">
        <label
          htmlFor="fx-reel-pause"
          className="fx-reel-toggle grid size-9 cursor-pointer place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
        >
          <span className="sr-only">Pause or play the photo reel</span>
          <svg className="fx-reel-icon-pause size-3.5" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="2.6" height="9" /><rect x="7.4" y="1.5" width="2.6" height="9" /></svg>
          <svg className="fx-reel-icon-play size-3.5" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" /></svg>
        </label>
        <div className="fx-reel-bar pointer-events-none w-40 gap-1.5 sm:w-56" aria-hidden="true">
          {shots.map((s, i) => (
            <span key={s.src} className="h-0.5 flex-1 overflow-hidden bg-white/35">
              <span className="fx-reel-tick block h-full bg-white" style={{ "--i": i } as React.CSSProperties} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
