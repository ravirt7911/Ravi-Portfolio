import React, { Component, Suspense, createContext, lazy, useCallback, useContext, useEffect, useState } from "react";

// The 3D helmet pulls in three.js, so it loads as its own chunk (and starts prefetching right away)
const loadSuitUp3D = () => import("./SuitUp3D");
const SuitUp3D = lazy(loadSuitUp3D);
loadSuitUp3D().catch(() => {});

class HelmetBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail && this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const RANGERS = [
  { id: "red", name: "Red" },
  { id: "blue", name: "Blue" },
  { id: "black", name: "Black" },
  { id: "white", name: "White" },
  { id: "green", name: "Green" },
];

// Theme-aware accent (readable text/borders) vs. the fixed suit color (fills)
export const rangerRgb = (id) => `var(--r-${id})`;
export const suitRgb = (id) => `var(--c-${id})`;

const STORAGE_KEY = "rtk-ranger";
const RangerContext = createContext(null);

export const prefersReducedMotion = () => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

const readStored = () => {
  try {
    const id = localStorage.getItem(STORAGE_KEY);
    return RANGERS.some((r) => r.id === id) ? id : "red";
  } catch {
    return "red";
  }
};

export const RangerProvider = ({ children }) => {
  const [ranger, setRanger] = useState(readStored);
  const [morphKey, setMorphKey] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--ranger", rangerRgb(ranger));
    root.dataset.ranger = ranger;
    root.dataset.theme = ranger === "white" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, ranger);
    } catch {}
  }, [ranger]);

  const playSuitUp = useCallback(() => {
    if (!prefersReducedMotion()) setMorphKey((k) => k + 1);
  }, []);

  const morph = useCallback(() => {
    playSuitUp();
    setRanger((current) => {
      const i = RANGERS.findIndex((r) => r.id === current);
      return RANGERS[(i + 1) % RANGERS.length].id;
    });
  }, [playSuitUp]);

  const morphTo = useCallback(
    (id) => {
      if (id === ranger) return;
      playSuitUp();
      setRanger(id);
    },
    [ranger, playSuitUp]
  );

  return (
    <RangerContext.Provider value={{ ranger, setRanger, morph, morphTo }}>
      {children}
      {morphKey > 0 && <MorphOverlay key={morphKey} quick />}
    </RangerContext.Provider>
  );
};

export const useRanger = () => useContext(RangerContext);

export const RangerPicker = ({ className = "" }) => {
  const { ranger, morphTo } = useRanger();
  return (
    <div className={`flex items-center gap-2.5 ${className}`} role="radiogroup" aria-label="Pick your Ranger color">
      {RANGERS.map((r) => (
        <button
          key={r.id}
          type="button"
          role="radio"
          aria-checked={ranger === r.id}
          aria-label={`${r.name} Ranger`}
          title={`${r.name} Ranger`}
          onClick={() => morphTo(r.id)}
          className={`h-4 w-4 rotate-45 rounded-[3px] border border-line/30 transition-transform duration-200 hover:scale-125 ${
            ranger === r.id ? "scale-125 ring-2 ring-cream/80 ring-offset-2 ring-offset-ink" : "opacity-70"
          }`}
          style={{ backgroundColor: `rgb(${suitRgb(r.id)})` }}
        />
      ))}
    </div>
  );
};

// Suit-up timeline in ms for the full intro; the quick morph plays it faster
const SUIT_UP = {
  streaks: 0,
  flash: 450,
  outline: 350,
  dome: 800,
  plates: 1050,
  visor: 1250,
  lock: 1550,
  name: 1650,
  glint: 1700,
  exit: 2500,
  exitLength: 450,
};

// Black suit disappears on the dark overlay, so it glows gunmetal instead
const glowRgb = (id) => (id === "black" ? "150 152 168" : suitRgb(id));

const DOME =
  "M100 14 C54 14 24 50 24 102 V176 C24 204 44 224 72 226 H128 C156 224 176 204 176 176 V102 C176 50 146 14 100 14 Z";
const VISOR =
  "M38 92 H162 C160 112 152 124 136 128 L114 134 V180 C114 184 111 186 108 186 H92 C89 186 86 184 86 180 V134 L64 128 C48 124 40 112 38 92 Z";

const HelmetLayer = ({ className = "", style, children }) => (
  <svg viewBox="0 0 200 240" className={`absolute inset-0 h-full w-full overflow-visible ${className}`} style={style}>
    {children}
  </svg>
);

const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 2) * 0.2;
  const dist = 110 + (i % 4) * 28;
  return { dx: Math.round(Math.cos(angle) * dist), dy: Math.round(Math.sin(angle) * dist), size: 3 + (i % 3) };
});

const HelmetDefs = ({ id }) => (
  <defs>
    <linearGradient id="hm-shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity="0.55" />
      <stop offset="0.28" stopColor="#000" stopOpacity="0" />
      <stop offset="0.62" stopColor="#000" stopOpacity="0.06" />
      <stop offset="1" stopColor="#000" stopOpacity="0.6" />
    </linearGradient>
    <linearGradient id="hm-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#000" stopOpacity="0.4" />
    </linearGradient>
    <radialGradient id="hm-sheen" cx="0.34" cy="0.2" r="0.6">
      <stop offset="0" stopColor="#fff" stopOpacity={id === "black" ? 0.35 : 0.55} />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="hm-silver" cx="0.35" cy="0.3" r="0.8">
      <stop offset="0" stopColor="#FAFBFD" />
      <stop offset="0.5" stopColor="#B4BAC8" />
      <stop offset="1" stopColor="#585D6E" />
    </radialGradient>
    <linearGradient id="hm-chin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#E9ECF3" />
      <stop offset="0.6" stopColor="#A3A9B9" />
      <stop offset="1" stopColor="#5E6374" />
    </linearGradient>
    <linearGradient id="hm-visor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={id === "black" ? "#6A6A7C" : "#34344A"} />
      <stop offset="0.45" stopColor="#0B0B14" />
      <stop offset="1" stopColor="#020204" />
    </linearGradient>
    <linearGradient id="hm-glint" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <clipPath id="hm-visor-clip">
      <path d={VISOR} />
    </clipPath>
    <filter id="hm-blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3" />
    </filter>
  </defs>
);

const SuitUpHelmet = ({ id, at }) => {
  const suit = `rgb(${suitRgb(id)})`;
  const glow = `rgb(${glowRgb(id)})`;

  return (
    <div className="suit-persp">
      <div className="suit-turn relative aspect-[5/6] w-[min(62vw,40vh,340px)]" style={{ animationDelay: at("outline") }}>
        <div
          className="suit-glow absolute -inset-1/4 rounded-full"
          style={{ background: `radial-gradient(closest-side, ${glow} , transparent)`, animationDelay: at("lock") }}
        />
        <div
          className="suit-ring absolute left-1/2 top-[45%] h-full w-full rounded-full border-2"
          style={{ borderColor: glow, animationDelay: at("lock") }}
        />

        {/* Energy blueprint traces the helmet before it materializes */}
        <HelmetLayer>
          <HelmetDefs id={id} />
          <path
            d={DOME}
            pathLength="1"
            className="suit-outline"
            fill="none"
            stroke={glow}
            strokeWidth="3"
            style={{ filter: `drop-shadow(0 0 6px ${glow})`, animationDelay: at("outline") }}
          />
        </HelmetLayer>

        {/* Shell drops in from above and lands with a small bounce */}
        <HelmetLayer className="suit-dome" style={{ animationDelay: at("dome") }}>
          <path d={DOME} fill={suit} />
          <path d={DOME} fill="url(#hm-shade)" />
          <path d={DOME} fill="url(#hm-floor)" />
          <path d={DOME} fill="url(#hm-sheen)" />
          <path d="M100 18 C93 34 91 62 93 90 H107 C109 62 107 34 100 18 Z" fill="#fff" fillOpacity="0.1" />
          <path d="M100 18 V92" stroke="#000" strokeOpacity="0.18" strokeWidth="1.5" />
          <ellipse cx="62" cy="46" rx="22" ry="8" transform="rotate(-30 62 46)" fill="#fff" fillOpacity="0.6" filter="url(#hm-blur)" />
          <path d="M52 44 C66 30 84 25 98 25" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d={DOME} fill="none" stroke={id === "black" ? glow : "#000"} strokeOpacity={id === "black" ? 0.55 : 0.25} strokeWidth="2" />
        </HelmetLayer>

        {/* Ear discs slide in from the sides, mouthplate rises from below */}
        <HelmetLayer className="suit-plate-l" style={{ animationDelay: at("plates") }}>
          <circle cx="26" cy="150" r="12" fill="url(#hm-silver)" stroke="#0A0A12" strokeOpacity="0.45" strokeWidth="2" />
          <circle cx="26" cy="150" r="5" fill="#0A0A12" fillOpacity="0.35" />
        </HelmetLayer>
        <HelmetLayer className="suit-plate-r" style={{ animationDelay: at("plates") }}>
          <circle cx="174" cy="150" r="12" fill="url(#hm-silver)" stroke="#0A0A12" strokeOpacity="0.45" strokeWidth="2" />
          <circle cx="174" cy="150" r="5" fill="#0A0A12" fillOpacity="0.35" />
        </HelmetLayer>
        <HelmetLayer className="suit-plate-b" style={{ animationDelay: at("plates") }}>
          <path d="M68 192 H132 C132 206 125 217 114 221 H86 C75 217 68 206 68 192 Z" fill="url(#hm-chin)" stroke="#0A0A12" strokeOpacity="0.4" strokeWidth="2" />
          <path d="M82 200 H118 M84 207 H116 M88 214 H112" stroke="#0A0A12" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
        </HelmetLayer>

        {/* Visor snaps down, flashes as it locks, then catches a glint */}
        <HelmetLayer className="suit-visor" style={{ animationDelay: at("visor") }}>
          <path d={VISOR} fill="url(#hm-visor)" stroke={glow} strokeOpacity="0.55" strokeWidth="2" />
          <g clipPath="url(#hm-visor-clip)">
            <path d="M44 86 L78 86 L56 134 L30 134 Z" fill="#fff" fillOpacity="0.12" />
            <path d="M88 86 L100 86 L78 134 L66 134 Z" fill="#fff" fillOpacity="0.07" />
            <path d="M40 98 H160" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="100" cy="176" rx="14" ry="6" fill={glow} fillOpacity="0.2" />
            <rect className="suit-glint" x="0" y="80" width="40" height="120" fill="url(#hm-glint)" style={{ animationDelay: at("glint") }} />
          </g>
          <path d={VISOR} fill="#fff" className="suit-visor-flash" style={{ animationDelay: at("lock") }} />
        </HelmetLayer>

        {/* Sparks burst out when the helmet locks */}
        {SPARKS.map((sp, i) => (
          <span
            key={i}
            className="suit-spark absolute left-1/2 top-[48%] rounded-full"
            style={{
              width: sp.size,
              height: sp.size,
              background: i % 3 === 0 ? "#fff" : glow,
              boxShadow: `0 0 8px 2px ${glow}`,
              "--dx": `${sp.dx}px`,
              "--dy": `${sp.dy}px`,
              animationDelay: at("lock"),
            }}
          />
        ))}
      </div>
    </div>
  );
};

// Paced timeline for the 3D version: one beat at a time, with room to breathe
const SUIT_UP_3D = {
  callout: 100,
  scanStart: 250,
  scanEnd: 950,
  dome: 750,
  plates: 1200,
  visor: 1350,
  lock: 1900,
  name: 2000,
  glint: 2050,
  exit: 2900,
  exitLength: 450,
};

export const MorphOverlay = ({ quick = false, onDone }) => {
  const { ranger } = useRanger();
  const [gone, setGone] = useState(false);
  const [flat, setFlat] = useState(false);
  const useFlat = useCallback(() => setFlat(true), []);
  const [startedAt] = useState(() => performance.now());

  const tl = flat ? SUIT_UP : SUIT_UP_3D;
  const speed = quick ? (flat ? 0.55 : 0.65) : 1;
  const at = (step) => `${Math.round(tl[step] * speed)}ms`;
  const total = (tl.exit + tl.exitLength) * speed + 50;
  const name = RANGERS.find((r) => r.id === ranger)?.name;
  const glow = `rgb(${glowRgb(ranger)})`;

  useEffect(() => {
    const t = setTimeout(() => {
      setGone(true);
      onDone && onDone();
    }, total);
    return () => clearTimeout(t);
  }, [total, onDone]);

  if (gone) return null;

  const skip = () => {
    setGone(true);
    onDone && onDone();
  };

  return (
    <div
      className={`suit-cover ${flat ? "" : "suit-cover-3d"} fixed inset-0 z-[100] cursor-pointer overflow-hidden`}
      style={{ "--suit-speed": speed, animationDelay: at("exit") }}
      onClick={skip}
      aria-hidden="true"
    >
      {flat && (
        <>
          {/* Five Ranger streaks converge on the center */}
          {RANGERS.map((r, i) => (
            <div
              key={r.id}
              className={`suit-streak absolute h-[3px] w-[45vw] rounded-full ${i % 2 ? "suit-streak-r right-1/2" : "suit-streak-l left-1/2"}`}
              style={{
                top: `${38 + i * 6}%`,
                background: `rgb(${glowRgb(r.id)})`,
                boxShadow: `0 0 12px 2px rgb(${glowRgb(r.id)})`,
                animationDelay: `${Math.round((SUIT_UP.streaks + i * 50) * speed)}ms`,
              }}
            />
          ))}
          <div
            className="suit-flash absolute inset-0"
            style={{ background: `radial-gradient(circle at 50% 45%, #fff, ${glow} 30%, transparent 65%)`, animationDelay: at("flash") }}
          />
        </>
      )}

      <div
        className={`suit-stage ${flat ? "" : "suit-stage-3d"} absolute inset-0 flex flex-col items-center justify-center gap-4 px-4 text-center`}
        style={{ animationDelay: at("exit") }}
      >
        {flat ? (
          <>
            <p
              className="suit-callout font-display text-5xl leading-none text-white sm:text-7xl"
              style={{ animationDelay: at("streaks"), textShadow: "3px 3px 0 #000" }}
            >
              It's Morphin' Time!
            </p>
            <SuitUpHelmet id={ranger} at={at} />
            <div className="suit-name flex flex-col items-center gap-3" style={{ animationDelay: at("name") }}>
              <p className="font-display text-5xl leading-none tracking-wide sm:text-6xl" style={{ color: glow, textShadow: `0 0 24px ${glow}` }}>
                {name} Ranger
              </p>
            </div>
          </>
        ) : (
          <>
            <HelmetBoundary onFail={useFlat}>
              <Suspense fallback={<div className="aspect-square w-[min(88vw,50vh,440px)]" />}>
                <SuitUp3D id={ranger} speed={speed} startedAt={startedAt} timeline={SUIT_UP_3D} onFail={useFlat} />
              </Suspense>
            </HelmetBoundary>
            {/* One line of text at a time in the same slot: the callout hands over to the name */}
            <div className="relative h-16 w-full sm:h-20">
              <p
                className="suit-callout-3d absolute inset-0 flex items-center justify-center font-display text-4xl leading-none tracking-wide text-white/90 sm:text-5xl"
                style={{ animationDelay: at("callout") }}
              >
                It's Morphin' Time!
              </p>
              <p
                className="suit-name-3d absolute inset-0 flex items-center justify-center font-display text-4xl leading-none tracking-[0.12em] sm:text-5xl"
                style={{ color: glow, animationDelay: at("name") }}
              >
                {name} Ranger
              </p>
            </div>
          </>
        )}
      </div>

      {!quick && (
        <p className="absolute inset-x-0 bottom-6 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-white/35">
          Tap to skip
        </p>
      )}
    </div>
  );
};
