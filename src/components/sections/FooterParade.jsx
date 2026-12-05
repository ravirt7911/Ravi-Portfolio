import React, { useEffect, useRef, useState } from "react";
import { useRanger } from "../Ranger";

// The footer is a parade of the things this portfolio is about: the five Mighty Morphin
// Rangers, a baller, a footballer, a coder and a Telugu-movie mass fan. They're flat,
// chibi-proportioned cartoons drawn in SVG. They walk one oval loop like a carousel:
// right along the front, then back along the far side, so everyone takes a turn up front.
//
// Hover someone and they stop, say something and do their move. Click a Ranger to suit
// the whole page up in their color.
//
// Cost: all the detail is static paint. Per frame only a few small groups per walker
// animate (legs, arms, a ball), each walker's track is a composited layer, and the
// hover effects' animations stay paused until you hover.

// ---- Palette

const OUTLINE = "#0d0d14";
const SILVER = "#C9CED8";
const GOLD = "#E8C14A";
const WHITE = "#F6F5F1";
const SUIT = { red: "#E5243B", blue: "#2470E8", green: "#14B85A", white: "#F3F3F6", black: "#24242E" };

// Figures face right in an 80 x 160 box. Ground is y = 156, hips pivot at (40, 102),
// shoulders at (40, 68), and the (big, chibi) head is centered at (43, 36).
const ol = (w = 1.8) => ({ stroke: `var(--ol, ${OUTLINE})`, strokeWidth: w, strokeLinejoin: "round", strokeLinecap: "round" });
const OL = ol();
const HIP = { transformOrigin: "40px 102px" };
const SHOULDER = { transformOrigin: "40px 68px" };

// ---- Shoes

const Shoe = ({ kind = "sneaker", color, sole = WHITE, accent }) => {
  switch (kind) {
    case "hightop":
      return (
        <g>
          <path d="M33 134 h13 v6 q11 0 12 9 v3 h-25 z" fill={color} {...OL} />
          <rect x="32" y="151" width="27" height="4.5" rx="2" fill={sole} {...OL} />
          <path d="M37 146 q9 2 17 -4" fill="none" stroke={WHITE} strokeWidth="1.8" />
          <path d="M36.5 136 h7 M36.5 139 h7" stroke={WHITE} strokeWidth="1" />
        </g>
      );
    case "cleat":
      return (
        <g>
          <path d="M33 140 h13 q11 0 12 9 v3 h-25 z" fill={color} {...OL} />
          <rect x="32" y="150.5" width="27" height="3.5" rx="1.5" fill={OUTLINE} />
          {[36, 42, 48, 54].map((x) => (
            <rect key={x} x={x} y="153.5" width="2.4" height="2.5" rx="0.6" fill={SILVER} />
          ))}
          <path d="M38 144 l14 3" stroke={OUTLINE} strokeWidth="1.2" />
        </g>
      );
    case "boot":
      return (
        <g>
          <path d="M33.5 124 h12 v16 q11 0 12 9 v3 h-24.5 z" fill={color} {...OL} />
          <rect x="32.5" y="151" width="26" height="4" rx="1.5" fill={sole} {...OL} />
          {accent && <path d="M36 124 h8 v3 h-8 z" fill={accent} />}
        </g>
      );
    case "slide":
      return (
        <g>
          <path d="M33 141 h12 q8 0 10 5" fill={WHITE} {...OL} />
          <path d="M31 150 h26 q3 0 3 3 v1.5 h-29 z" fill="#1d1d25" {...OL} />
          <path d="M38 146 q8 -4 16 1 l1 4 h-18 z" fill={color} {...OL} />
        </g>
      );
    case "chappal":
      return (
        <g>
          <path d="M33 141 h12 q9 0 11 7 l1 3 h-25 z" fill="#A86B3C" {...OL} />
          <path d="M31 151 h27 q2 0 2 2 v1.5 h-29 z" fill="#8B5A2B" {...OL} />
          <path d="M44 151 q2 -7 9 -4" fill="none" stroke="#C0392B" strokeWidth="2.2" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M33 140 h13 q11 0 12 9 v3 h-25 z" fill={color} {...OL} />
          <rect x="32" y="151" width="27" height="4.5" rx="2" fill={sole} {...OL} />
        </g>
      );
  }
};

// ---- Limbs. Bands are [y, height, color] stripes painted across the limb.

const Leg = ({ back, still, lower, upper, upperTo = 124, bands = [], shoe }) => (
  <g className={still ? undefined : back ? "limb-b" : "limb-a"} style={HIP}>
    <rect x="34.5" y="98" width="11" height="44" rx="5.5" fill={lower} />
    {upper && <path d={`M34.5 103.5 a5.5 5.5 0 0 1 11 0 V${upperTo} h-11 z`} fill={upper} />}
    {bands.map(([y, h, c]) => (
      <rect key={y} x="34.5" y={y} width="11" height={h} fill={c} />
    ))}
    <rect x="34.5" y="98" width="11" height="44" rx="5.5" fill="none" {...OL} />
    <Shoe {...shoe} />
    {back && <rect x="31" y="97" width="30" height="60" fill="#000" opacity="0.28" clipPath="url(#pp-leg)" />}
  </g>
);

const Arm = ({ back, still, skin, sleeve, sleeveTo = 80, bands = [], hand, rotate = 0, className }) => (
  <g className={className || (still ? undefined : back ? "limb-a" : "limb-b")} style={{ ...SHOULDER, rotate: `${rotate}deg` }}>
    <rect x="35.5" y="64" width="9" height="34" rx="4.5" fill={skin} />
    {sleeve && <path d={`M35.5 68.5 a4.5 4.5 0 0 1 9 0 V${sleeveTo} h-9 z`} fill={sleeve} />}
    {bands.map(([y, h, c]) => (
      <rect key={y} x="35.5" y={y} width="9" height={h} fill={c} />
    ))}
    <rect x="35.5" y="64" width="9" height="34" rx="4.5" fill="none" {...OL} />
    <circle cx="40.5" cy="100" r="5.2" fill={hand || skin} {...OL} />
    {back && <rect x="34" y="62" width="13" height="44" fill="#000" opacity="0.28" clipPath="url(#pp-arm)" />}
  </g>
);

// The front arm sits in a wrapper that swings up into a pose on hover
const PoseArm = ({ pose = -120, children }) => (
  <g className="pose-arm" style={{ ...SHOULDER, "--pose": `${pose}deg` }}>
    {children}
  </g>
);

const Torso = ({ fill, children }) => (
  <g>
    <path d="M27 70 q0 -10 10 -10 h8 q11 0 12 10 l1 26 q0 8 -8 8 h-15 q-8 0 -8 -8 z" fill={fill} />
    <g clipPath="url(#pp-torso)">{children}</g>
    <path d="M27 70 q0 -10 10 -10 h8 q11 0 12 10 l1 26 q0 8 -8 8 h-15 q-8 0 -8 -8 z" fill="none" {...OL} />
  </g>
);

// ---- Faces

const Head = ({ skin, back, children }) => (
  <g>
    {back}
    <rect x="37.5" y="52" width="10" height="10" fill={skin} {...OL} />
    <circle cx="43" cy="36" r="19" fill={skin} {...OL} />
    <ellipse cx="34.5" cy="39" rx="3.4" ry="4.4" fill={skin} {...OL} />
    <path d="M34 37 q1.6 2 0 4" fill="none" stroke={OUTLINE} strokeWidth="1" opacity="0.6" />
    <path d="M60.5 34.5 q5 4 0.5 6.5" fill={skin} {...OL} />
    <circle cx="55" cy="44" r="2.6" fill="#FF6B6B" opacity="0.3" />
    {children}
  </g>
);

const Eye = ({ x = 52.5, y = 35, look = [1.2, 0.4], lid }) => (
  <g>
    <ellipse cx={x} cy={y} rx="3.6" ry="4.2" fill={WHITE} {...ol(1.2)} />
    <circle cx={x + look[0]} cy={y + look[1]} r="2" fill="#141418" />
    <circle cx={x + look[0] + 0.8} cy={y + look[1] - 0.9} r="0.7" fill={WHITE} />
    {lid && <path d={`M${x - 3.8} ${y - 0.5} q3.8 -2.4 7.6 0 v-4.5 h-7.6 z`} fill={lid} {...ol(1.1)} />}
  </g>
);

// ---- Characters

const RANGER_TRIM = { white: GOLD };
const SHIELD = { green: true, white: true };

const RangerHelmet = ({ id }) => {
  const suit = SUIT[id];
  return (
    <g>
      <rect x="37" y="52" width="11" height="10" fill={suit} {...OL} />
      <circle cx="43" cy="36" r="20" fill={suit} {...OL} />
      <path d="M29 27 q6 -10 17 -10" fill="none" stroke={WHITE} strokeWidth="3" opacity="0.45" strokeLinecap="round" />
      {/* Zord motifs */}
      {id === "red" && <path d="M45.5 26 l2 -3.5 l2 3.5 l2 -3.5 l2 3.5 l2 -3.5 l2 3.5" fill="none" stroke={SILVER} strokeWidth="1.3" />}
      {id === "blue" && (
        <g fill={SILVER} {...ol(1)}>
          <path d="M47 19 l2 -8 l4 7 z" />
          <path d="M55 21.5 l5 -6 l1.5 8 z" />
        </g>
      )}
      {id === "green" && <path d="M27 22 l3 -7 l3 5 l3 -7 l3 6 l3 -7 l2 7" fill={GOLD} {...ol(1)} />}
      {id === "white" && (
        <g stroke={OUTLINE} strokeWidth="2.6" strokeLinecap="round">
          <path d="M26 31 l9 3" />
          <path d="M25.5 39 l9 1" />
          <path d="M27 47 l8 -2" />
        </g>
      )}
      {/* The classic T visor with silver trim */}
      <path
        d="M45 26.5 h15 q3.8 0 3.8 4 v6.5 q0 2 -2 2 h-4 v10 h-7 v-10 h-5.8 z"
        fill="#0b0b10"
        stroke={id === "white" ? GOLD : SILVER}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M48 29.5 h6" stroke={WHITE} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
      <rect x="48" y="50" width="12.5" height="6" rx="2" fill={SILVER} {...OL} />
      <path d="M51 51.5 v3 M54 51.5 v3 M57 51.5 v3" stroke="#7d8290" strokeWidth="0.9" />
      {id === "black" && <path d="M46.5 47 q-4 6 1.5 10.5 M61.5 47 q3 5 0 9" fill="none" stroke={WHITE} strokeWidth="2" strokeLinecap="round" />}
      <circle cx="34" cy="40" r="4.6" fill={SILVER} {...OL} />
      <circle cx="34" cy="40" r="1.8" fill={id === "white" ? GOLD : suit} />
    </g>
  );
};

const Ranger = ({ id }) => {
  const suit = SUIT[id];
  const glove = WHITE;
  const cuff = RANGER_TRIM[id] || suit;
  const legs = { lower: suit, bands: [], shoe: { kind: "boot", color: WHITE, accent: cuff } };
  return (
    <g style={id === "black" ? { "--ol": "#6b6b80" } : undefined}>
      <Arm back skin={suit} hand={glove} bands={[[88, 10, glove]]} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={suit}>
        {SHIELD[id] ? (
          <g>
            <path d="M24 60 h36 v12 q-18 12 -36 0 z" fill={GOLD} {...ol(1.4)} />
            {[33, 40, 47].map((x) => (
              <rect key={x} x={x - 2.5} y="63.5" width="5" height="5" transform={`rotate(45 ${x} 66)`} fill={id === "white" ? OUTLINE : WHITE} />
            ))}
          </g>
        ) : (
          [32, 39.5, 47, 54.5].map((x) => <rect key={x} x={x - 2.6} y="66" width="5.2" height="5.2" transform={`rotate(45 ${x} 68.6)`} fill={WHITE} />)
        )}
        {id === "white" && <path d="M30 80 l10 4 M29 88 l11 3" stroke={OUTLINE} strokeWidth="2.4" strokeLinecap="round" />}
        <rect x="24" y="93" width="38" height="6" fill="#16161c" />
        <rect x="45.5" y="91.5" width="11" height="9" rx="2" fill={SILVER} {...ol(1.2)} />
        <circle cx="51" cy="96" r="2.4" fill="#C0392B" {...ol(0.8)} />
        <rect x="27" y="98" width="7" height="8" rx="1.5" fill="#55555f" />
      </Torso>
      {id === "green" && <path d="M30.5 90 h3 v14 l-1.5 3 l-1.5 -3 z" fill={GOLD} {...ol(1)} />}
      {id === "white" && <circle cx="31" cy="92" r="3" fill={WHITE} stroke={GOLD} strokeWidth="1.5" />}
      <RangerHelmet id={id} />
      <PoseArm pose={-95}>
        <Arm skin={suit} hand={glove} bands={[[88, 10, glove], [87, 2.5, cuff]]} />
      </PoseArm>
      {/* Hover: the morph sparkles */}
      <g className="fx">
        {[
          [18, 18, 0],
          [66, 12, 0.15],
          [72, 44, 0.3],
          [14, 52, 0.45],
        ].map(([x, y, d]) => (
          <path
            key={x}
            className="fx-spark"
            d={`M${x} ${y - 5} L${x + 1.4} ${y - 1.4} L${x + 5} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 5} L${x - 1.4} ${y + 1.4} L${x - 5} ${y} L${x - 1.4} ${y - 1.4} Z`}
            fill={id === "black" ? SILVER : id === "white" ? GOLD : suit}
            style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${d}s` }}
          />
        ))}
      </g>
    </g>
  );
};

// ---- Rangers from other seasons. They share the body, pose and sparkles; each
// season gets its own helmet, suit details and signature gear.

const HUES = { ...SUIT, yellow: "#F7C600", purple: "#7B3FBF" };

const Sparkles = ({ color }) => (
  <g className="fx">
    {[
      [18, 18, 0],
      [66, 12, 0.15],
      [72, 44, 0.3],
      [14, 52, 0.45],
    ].map(([x, y, d]) => (
      <path
        key={x}
        className="fx-spark"
        d={`M${x} ${y - 5} L${x + 1.4} ${y - 1.4} L${x + 5} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 5} L${x - 1.4} ${y + 1.4} L${x - 5} ${y} L${x - 1.4} ${y - 1.4} Z`}
        fill={color}
        style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${d}s` }}
      />
    ))}
  </g>
);

const HelmetShell = ({ color, children }) => (
  <g>
    <rect x="37" y="52" width="11" height="10" fill={color} {...OL} />
    <circle cx="43" cy="36" r="20" fill={color} {...OL} />
    <path d="M29 27 q6 -10 17 -10" fill="none" stroke={WHITE} strokeWidth="3" opacity="0.4" strokeLinecap="round" />
    {children}
  </g>
);

// SPD: police visor, the ranger's number on the helmet, black lower suit, gold badge
const SpdRanger = ({ id, num }) => {
  const c = HUES[id];
  const legs = { lower: "#16161c", bands: [[118, 4, c]], shoe: { kind: "boot", color: "#16161c", sole: WHITE, accent: WHITE } };
  return (
    <g>
      <Arm back skin={c} hand={WHITE} bands={[[82, 6, "#16161c"], [88, 10, WHITE]]} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={c}>
        <rect x="24" y="84" width="38" height="24" fill="#16161c" />
        <rect x="24" y="62" width="38" height="4.5" fill={WHITE} />
        <path d="M24 82 h38" stroke={WHITE} strokeWidth="1.5" />
        <path d="M47 70 h9 v6 q-4.5 4 -9 0 z" fill={GOLD} {...ol(1)} />
        <circle cx="51.5" cy="73" r="1.6" fill="#16161c" />
        <rect x="24" y="93" width="38" height="6" fill={SILVER} />
        <rect x="46" y="92" width="9" height="8" rx="1.5" fill="#16161c" {...ol(1)} />
      </Torso>
      <HelmetShell color={c}>
        <rect x="37" y="13" width="10" height="4" rx="1.5" fill={WHITE} {...ol(1)} />
        <circle cx="32" cy="35" r="7" fill="#16161c" {...ol(1.2)} />
        <text x="32" y="39.5" textAnchor="middle" fontFamily="'Bebas Neue', Impact, sans-serif" fontSize="13" fill={WHITE}>
          {num}
        </text>
        <rect x="44" y="23" width="20" height="21" rx="6" fill="#0b0b10" stroke={SILVER} strokeWidth="1.4" />
        <path d="M48 27 h7" stroke={WHITE} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
        <rect x="47" y="48" width="14" height="6.5" rx="2" fill={SILVER} {...OL} />
      </HelmetShell>
      <PoseArm pose={-95}>
        <Arm skin={c} hand={WHITE} bands={[[82, 6, "#16161c"], [88, 10, WHITE]]} />
      </PoseArm>
      <Sparkles color={c} />
    </g>
  );
};

// Jungle Fury: animal ears, a fanged jaw visor, animal markings, wrist morpher
const JungleRanger = ({ id, animal }) => {
  const c = HUES[id];
  const mark = animal === "wolf" ? SILVER : "#16161c";
  const legs = { lower: c, bands: [[106, 3, "#16161c"]], shoe: { kind: "boot", color: WHITE, accent: c } };
  const arm = { skin: c, hand: WHITE, bands: [[88, 10, WHITE], [83, 4, "#16161c"], [84, 2, GOLD]] };
  return (
    <g>
      <Arm back {...arm} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={c}>
        <rect x="24" y="58" width="7" height="50" fill="#16161c" />
        {animal === "tiger" && <path d="M36 66 l8 4 M34 76 l10 3 M37 86 l9 2" stroke={mark} strokeWidth="2.6" strokeLinecap="round" />}
        {animal === "cheetah" &&
          [
            [38, 68],
            [47, 74],
            [36, 82],
            [50, 86],
          ].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill={mark} />)}
        {animal === "wolf" && <path d="M38 66 l5 8 l5 -8 M37 76 l6 8 l6 -8" fill="none" stroke={mark} strokeWidth="2" strokeLinejoin="round" />}
        <rect x="24" y="93" width="38" height="6" fill="#16161c" />
        <rect x="46" y="91.5" width="10" height="9" rx="2" fill={GOLD} {...ol(1.2)} />
      </Torso>
      <HelmetShell color={c}>
        <path d="M26 24 l1.5 -12 l9 7 z M36 18 l4.5 -11 l6.5 9 z" fill={c} {...ol(1.3)} />
        <path d="M28.5 19.5 l0.6 -4 l2.6 2.2 z M39.6 14.5 l1.4 -3 l1.8 2.6 z" fill="#16161c" opacity="0.6" />
        {animal === "tiger" && <path d="M26 33 l7 2 M25 41 l7 0" stroke="#16161c" strokeWidth="2.4" strokeLinecap="round" />}
        {animal === "cheetah" && <path d="M28 33 h.1 M31 40 h.1 M27 45 h.1" stroke="#16161c" strokeWidth="3" strokeLinecap="round" />}
        {animal === "wolf" && <path d="M27 30 q4 -6 10 -8" fill="none" stroke={SILVER} strokeWidth="2" />}
        <path d="M44 27 h17 q4 0 4 5 v5 q-1.5 6 -7 7 h-14 z" fill="#0b0b10" stroke={SILVER} strokeWidth="1.3" />
        <path d="M47 44 l1.6 -4 l1.6 4 M53 44 l1.6 -4 l1.6 4 M59 43.5 l1.5 -3.5 l1.3 3" fill={WHITE} />
        <rect x="47" y="48.5" width="13" height="6" rx="2" fill={SILVER} {...OL} />
      </HelmetShell>
      <PoseArm pose={-95}>
        <Arm {...arm} />
      </PoseArm>
      <Sparkles color={c} />
    </g>
  );
};

// Ninja Storm: slit visor, ninja wrap with knot tails, sword on the back
const NinjaRanger = ({ id }) => {
  const c = HUES[id];
  const legs = { lower: c, bands: [[124, 18, "#16161c"]], shoe: { kind: "boot", color: "#16161c", accent: c } };
  const arm = { skin: c, sleeve: "#16161c", sleeveTo: 76, hand: "#16161c", bands: [[86, 3, c], [89, 9, "#16161c"]] };
  return (
    <g>
      {/* Ninja sword strapped across the back */}
      <g transform="rotate(-28 30 70)">
        <rect x="27.5" y="44" width="5" height="16" rx="1.5" fill="#16161c" {...ol(1.2)} />
        <rect x="24.5" y="59" width="11" height="3.5" rx="1" fill={c} {...ol(1)} />
        <rect x="28" y="62" width="4" height="30" fill="#55555f" {...ol(1)} />
      </g>
      <Arm back {...arm} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={c}>
        <path d="M24 58 h38 v8 l-19 14 l-19 -14 z" fill="#16161c" />
        <rect x="40" y="70" width="6" height="6" transform="rotate(45 43 73)" fill={WHITE} />
        <path d="M24 92 l38 -2 v8 l-38 2 z" fill="#16161c" />
        <circle cx="51" cy="94.5" r="3" fill={SILVER} {...ol(1)} />
      </Torso>
      <HelmetShell color={c}>
        {/* Wrap band and its knot tails */}
        <path d="M24 34 q20 -6 41 -3 l0 5 q-21 -3 -41 3 z" fill="#16161c" />
        <path d="M24.5 36 q-8 -2 -13 4 q6 0 9 2 q-6 4 -7 9 q7 -4 12 -10 z" fill={c} stroke="#16161c" strokeWidth="1.6" strokeLinejoin="round" className="ninja-tails" />
        <path d="M45 30 h17 q3.5 0 3.5 3.5 l-2.5 5.5 h-17.5 z" fill="#0b0b10" stroke={SILVER} strokeWidth="1.3" />
        <path d="M51 22 q3 -4 6 0 q-3 1 -3 4 q-1 -3 -3 -4 z" fill={WHITE} />
        <rect x="47" y="44" width="14" height="9" rx="2" fill={SILVER} {...OL} />
        <path d="M50 46 v5 M54 46 v5 M58 46 v5" stroke="#7d8290" strokeWidth="0.9" />
      </HelmetShell>
      <PoseArm pose={-95}>
        <Arm {...arm} />
      </PoseArm>
      <Sparkles color={c} />
    </g>
  );
};

// Mystic Force: gold trim, chest emblem, creature helmets and a cape
const MysticRanger = ({ id, creature }) => {
  const c = HUES[id];
  const cape = id === "red" ? "#B51C2E" : id === "green" ? "#0F8A44" : c;
  const legs = { lower: c, bands: [], shoe: { kind: "boot", color: WHITE, accent: GOLD } };
  const arm = { skin: c, hand: WHITE, bands: [[88, 10, WHITE], [86, 2.5, GOLD]] };
  return (
    <g>
      {/* The cape flows behind everything */}
      <path className="cape" d="M30 60 q-12 22 -12 50 q8 6 14 -1 q1 -26 6 -46 z" fill={cape} {...OL} />
      <Arm back {...arm} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={c}>
        <path d="M24 60 h38" stroke={GOLD} strokeWidth="3" />
        <circle cx="48" cy="75" r="5.5" fill={GOLD} {...ol(1.2)} />
        <path d="M48 70.5 l1.5 3 l3 1.5 l-3 1.5 l-1.5 3 l-1.5 -3 l-3 -1.5 l3 -1.5 z" fill={c} />
        <rect x="24" y="93" width="38" height="6" fill={GOLD} />
        <rect x="46" y="91.5" width="10" height="9" rx="2" fill={c} stroke={GOLD} strokeWidth="1.6" />
      </Torso>
      <HelmetShell color={c}>
        {creature === "phoenix" && <path d="M30 22 q8 -14 22 -8 q-8 0 -12 5 q8 -4 16 2 q-10 -1 -15 4 z" fill={GOLD} {...ol(1)} />}
        {creature === "minotaur" && <path d="M30 20 q-8 -6 -6 -14 q4 8 11 9 z M50 16 q6 -8 14 -7 q-6 4 -8 11 z" fill={GOLD} {...ol(1.2)} />}
        {/* Winged visor */}
        <path d="M43 30 q10 -6 22 -2 l-1.5 8 q-4 -1 -7.5 2 l-1.5 8 h-5 v-8 q-3 -3 -6.5 -8 z" fill="#0b0b10" stroke={GOLD} strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="48" y="49" width="12" height="6" rx="2" fill={GOLD} {...OL} />
      </HelmetShell>
      <PoseArm pose={-95}>
        <Arm {...arm} />
      </PoseArm>
      <Sparkles color={c === HUES.green ? GOLD : c} />
    </g>
  );
};

const SEASON = { spd: SpdRanger, jungle: JungleRanger, ninja: NinjaRanger, mystic: MysticRanger };
const AnyRanger = (props) => {
  const Suit = SEASON[props.season] || Ranger;
  return <Suit {...props} />;
};

// ---- Hair, beards and mouths shared by the athletes. Each hair style returns the
// layer behind the head (if any) and the layer on top of it.

const hair = (style, color) => {
  const line = { fill: color, ...OL };
  const shine = <path d="M33 17 q8 -4 16 -1" fill="none" stroke={WHITE} strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />;
  switch (style) {
    case "hightop":
      return [
        null,
        <g>
          <path d="M25 33 v-15 q0 -7 8 -7 h17 q9 0 10 8 l0.5 13 q-11 -4 -18 -4 q-9 0 -17.5 5 z" {...line} />
          <path d="M29 14 h3 M36 13 h3 M43 13 h3 M50 14 h3" stroke={WHITE} strokeWidth="1.2" opacity="0.25" strokeLinecap="round" />
        </g>,
      ];
    case "afro":
      return [
        <g>
          {[
            [26, 22, 9],
            [36, 14, 10],
            [48, 13, 10],
            [57, 20, 8],
            [24, 33, 8],
            [41, 22, 14],
          ].map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} {...line} />
          ))}
          <circle cx="41" cy="22" r="13" fill={color} />
        </g>,
        <path d="M24 34 q-1 -18 19 -19 q16 0 19 12 q-9 -4 -19 -3 q-10 1 -19 10 z" fill={color} />,
      ];
    case "cornrows":
      return [
        null,
        <g>
          <path d="M24.5 34 q-1.5 -21 18.5 -21.5 q17 0 18.5 14 q-8 -5 -18 -3.5 q-11 1.5 -19 11 z" {...line} />
          <path d="M27 31 q9 -14 25 -15 M28 25 q9 -9 22 -8 M30 35 q10 -16 28 -12" fill="none" stroke={WHITE} strokeWidth="1" opacity="0.3" />
        </g>,
      ];
    case "buzz":
    case "fade":
      return [
        null,
        <g>
          <path
            d={style === "fade" ? "M24.5 33 q-1 -23 19 -24 q17 0 18 14 q-8 -6 -18 -4 q-11 2 -19 14 z" : "M24.5 34 q-1.5 -21 18.5 -21.5 q17 0 18.5 14 q-8 -5 -18 -3.5 q-11 1.5 -19 11 z"}
            {...line}
          />
          {style === "fade" && <path d="M25 30 q-1 8 3 15" fill="none" stroke={color} strokeWidth="3" opacity="0.4" />}
          {shine}
        </g>,
      ];
    case "manbun":
      return [
        null,
        <g>
          <path d="M24.5 35 q-2 -19 18.5 -20 q15 0 18.5 12 q-10 -5 -21 -3 q-9 2 -16 11 z" {...line} />
          <path d="M27 38 q-1 6 3 10" fill="none" stroke={color} strokeWidth="3" opacity="0.35" />
          <circle cx="27" cy="18" r="6" {...line} />
          <path d="M30 22 l3 -3" stroke="rgb(var(--ranger))" strokeWidth="2" strokeLinecap="round" />
        </g>,
      ];
    case "curls":
      return [
        null,
        <g>
          <path d="M24.5 34 q-1 -18 18.5 -19 q16 0 18.5 12 q-9 -4 -19 -3 q-10 1 -18 10 z" fill={color} />
          {[
            [26, 30],
            [27, 22],
            [33, 16],
            [41, 13],
            [49, 14],
            [56, 19],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="5.6" {...line} />
          ))}
        </g>,
      ];
    case "mohawk":
      return [
        null,
        <g>
          <path d="M24.5 34 q-1.5 -21 18.5 -21.5 q17 0 18.5 14 q-8 -5 -18 -3.5 q-11 1.5 -19 11 z" fill={color} opacity="0.35" />
          <path d="M27 22 q8 -16 30 -9 l-3 7 q-11 -5 -22 3 z" {...line} />
        </g>,
      ];
    case "long":
      return [
        <path d="M23 30 q-4 24 5 36 l10 -2 q-8 -12 -5 -32 z" {...line} />,
        <g>
          <path d="M24.5 34 q-1 -21 18.5 -21.5 q17 0 18.5 14 q-9 -6 -19 -4 q-10 2 -18 11.5 z" {...line} />
          <path d="M26 27 q16 -9 34 -3" fill="none" stroke={WHITE} strokeWidth="2" />
        </g>,
      ];
    case "bald":
    default:
      return [null, <path d="M30 22 q5 -6 13 -7" fill="none" stroke={WHITE} strokeWidth="2" opacity="0.35" strokeLinecap="round" />];
  }
};

const Beard = ({ color }) => <path d="M33.5 43 q1 13 14 14.5 q11 0.5 14 -8 q-6 4 -12 2 q-9 -2.5 -16 -8.5 z" fill={color} {...ol(1.2)} />;

const Mouth = ({ kind }) => {
  switch (kind) {
    case "tongue":
      return (
        <g>
          <path d="M51 45 q5.5 6 11 -0.5 z" fill="#3a0d12" {...ol(1.3)} />
          <ellipse cx="57.5" cy="48.6" rx="2.8" ry="2" fill="#FF7A93" {...ol(0.9)} />
        </g>
      );
    case "o":
      return <ellipse cx="56.5" cy="47.5" rx="2" ry="2.4" fill="#3a0d12" {...ol(1)} />;
    case "grin":
      return (
        <g>
          <path d="M50.5 44.5 q6 6.5 12 -0.5 z" fill={WHITE} {...ol(1.3)} />
          <path d="M51.5 45.5 h10" stroke={OUTLINE} strokeWidth="0.8" />
        </g>
      );
    default:
      return <path d="M52.5 46.5 q4 2.2 8 -0.8" fill="none" stroke="#141418" strokeWidth="1.7" strokeLinecap="round" />;
  }
};

// ---- Basketball. Team colors only, no names or logos.

const HOOP_TEAMS = {
  lakers: { jersey: "#552583", trim: "#FDB927", number: "#FDB927" },
  bulls: { jersey: "#CE1141", trim: "#16161c", number: WHITE },
  celtics: { jersey: "#007A33", trim: WHITE, number: WHITE },
  warriors: { jersey: "#1D428A", trim: "#FFC72C", number: "#FFC72C" },
  heat: { jersey: "#2a2a31", trim: "#E0263A", number: "#F9A01B" },
  knicks: { jersey: "#006BB6", trim: "#F58426", number: "#F58426" },
};

const Baller = ({ team = "lakers", skin = "#7B4B2A", hairStyle = "hightop", hairColor = "#2a2a33", num = 7, band = true, beard, mouth = "tongue", kicks = "#E63946" }) => {
  const { jersey, trim, number } = HOOP_TEAMS[team];
  const [hairBack, hairFront] = hair(hairStyle, hairColor);
  const legs = { lower: skin, upper: jersey, upperTo: 126, bands: [[120, 3, trim], [131, 11, WHITE]], shoe: { kind: "hightop", color: kicks } };
  return (
    <g>
      <Arm back skin={skin} bands={[[74, 9, "#16161c"]]} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={jersey}>
        <path d="M27 60 v46" stroke={trim} strokeWidth="3" />
        <text x="47" y="92" textAnchor="middle" fontFamily="'Bebas Neue', Impact, sans-serif" fontSize="22" fill={number} stroke={OUTLINE} strokeWidth="0.8" paintOrder="stroke">
          {num}
        </text>
        <rect x="24" y="96" width="38" height="10" fill={jersey} />
        <path d="M24 97 h38" stroke={trim} strokeWidth="1.6" />
      </Torso>
      <path d="M37 60 q7 8 14 0" fill="none" stroke={trim} strokeWidth="2.4" />
      <Head skin={skin} back={hairBack}>
        {hairFront}
        {band && <path d="M24.5 29.5 q18 -7 36 -1 l0.3 5.5 q-18 -6 -36.3 1 z" fill={trim === "#16161c" ? WHITE : trim} {...ol(1.2)} />}
        <Eye look={[1.5, 0]} />
        <path d="M48.5 28.8 l8.5 2.6" stroke="#141418" strokeWidth="2.2" strokeLinecap="round" />
        {beard && <Beard color={hairColor} />}
        <Mouth kind={mouth} />
      </Head>
      {/* Dribbling arm and ball; on hover the ball goes up onto a fingertip */}
      <PoseArm pose={-78}>
        <Arm still skin={skin} rotate={-32} className="dribble-arm" bands={[[86, 6, WHITE]]} />
      </PoseArm>
      <g className="dribble-ball hide-on-pose">
        <circle cx="64" cy="147" r="8" fill="#E8792F" {...OL} />
        <path d="M56 147 h16 M64 139 v16 M58.5 141.5 q5 5.5 0 11 M69.5 141.5 q-5 5.5 0 11" fill="none" stroke={OUTLINE} strokeWidth="1.1" />
      </g>
      <g className="fx">
        <g className="fx-spin" style={{ transformOrigin: "72px 45px" }}>
          <circle cx="72" cy="45" r="7.5" fill="#E8792F" {...OL} />
          <path d="M64.5 45 h15 M72 37.5 v15 M67 40 q4.6 5 0 10 M77 40 q-4.6 5 0 10" fill="none" stroke={OUTLINE} strokeWidth="1.1" />
        </g>
      </g>
    </g>
  );
};

// ---- Football. Kit colors and patterns only, no crests or names.

const KITS = {
  real: { shirt: WHITE, shorts: WHITE, socks: WHITE, band: GOLD, collar: GOLD, sleeves: WHITE },
  united: { shirt: "#DA291C", shorts: WHITE, socks: "#16161c", band: "#DA291C", collar: WHITE },
  juve: { shirt: WHITE, pattern: "stripes", alt: "#16161c", shorts: WHITE, socks: WHITE, band: "#16161c", collar: GOLD },
  brazil: { shirt: "#FFDC02", shorts: "#0C4DA2", socks: WHITE, band: "#009739", collar: "#009739", sleeves: "#FFDC02", cuff: "#009739" },
  india: { shirt: "#1F4FB6", shorts: WHITE, socks: "#1F4FB6", band: "#FF8A1F", collar: "#FF8A1F", cuff: "#FF8A1F" },
  arsenal: { shirt: "#EF0107", sleeves: WHITE, shorts: WHITE, socks: WHITE, band: "#EF0107", collar: WHITE },
  inter: { shirt: "#0068A8", pattern: "stripes", alt: "#16161c", shorts: "#16161c", socks: "#16161c", band: "#0068A8", collar: GOLD },
  psg: { shirt: "#0A1F44", pattern: "center", alt: "#DA291C", shorts: "#0A1F44", socks: "#0A1F44", band: "#DA291C", collar: "#DA291C" },
};

const Footballer = ({ kit = "real", skin = "#C68642", hairStyle = "manbun", hairColor = "#3a2416", boots = "#9BE15D", captain, beard, mouth = "o" }) => {
  const k = KITS[kit];
  const sleeves = k.sleeves || k.shirt;
  const [hairBack, hairFront] = hair(hairStyle, hairColor);
  const legs = { lower: k.socks, upper: k.shorts, upperTo: 120, bands: [[128, 3, k.band]], shoe: { kind: "cleat", color: boots } };
  const armBands = k.cuff ? [[76, 3, k.cuff]] : [];
  return (
    <g>
      <Arm back skin={skin} sleeve={sleeves} sleeveTo={79} bands={armBands} />
      <Leg back {...legs} />
      <Leg {...legs} />
      <Torso fill={k.shirt}>
        {k.pattern === "stripes" &&
          [30, 40, 50].map((x) => <rect key={x} x={x} y="58" width="5" height="50" fill={k.alt} />)}
        {k.pattern === "center" && (
          <g>
            <rect x="36" y="58" width="11" height="50" fill={WHITE} />
            <rect x="38" y="58" width="7" height="50" fill={k.alt} />
          </g>
        )}
        <circle cx="51" cy="72" r="2.6" fill={k.collar} {...ol(0.8)} />
        <rect x="24" y="97" width="38" height="10" fill={k.shorts} />
      </Torso>
      <path d="M37 60 q7 7 14 0" fill="none" stroke={k.collar} strokeWidth="2.6" />
      <Head skin={skin} back={hairBack}>
        {hairFront}
        <Eye look={[1.4, 1.6]} />
        <path d="M48.5 29.5 q4 -1.5 8 0.5" fill="none" stroke={hairStyle === "bald" ? "#2B1B12" : hairColor} strokeWidth="2.2" strokeLinecap="round" />
        {beard && <Beard color={hairColor} />}
        <Mouth kind={mouth} />
      </Head>
      <PoseArm pose={-60}>
        <Arm skin={skin} sleeve={sleeves} sleeveTo={79} bands={[...armBands, ...(captain ? [[70, 5, "#FFD23F"]] : [])]} />
      </PoseArm>
      <g className="juggle-ball hide-on-pose">
        <circle cx="62" cy="148" r="6.5" fill={WHITE} {...OL} />
        <path d="M62 144.5 l3 2.3 -1.2 3.5 h-3.6 l-1.2 -3.5 z" fill={OUTLINE} />
      </g>
      <g className="fx">
        <g className="fx-header">
          <circle cx="43" cy="9" r="6.5" fill={WHITE} {...OL} />
          <path d="M43 5.5 l3 2.3 -1.2 3.5 h-3.6 l-1.2 -3.5 z" fill={OUTLINE} />
        </g>
      </g>
    </g>
  );
};

const Coder = ({ skin = "#F1C27D", hoodie = "#41466E", hoodieDark = "#33375A", beanie = "#E76F51", beanieDark = "#C4553B", hairColor = "#6b4423" }) => {
  const joggers = "#5C5F6E";
  const accent = "rgb(var(--ranger))";
  return (
    <g>
      <Leg back lower={joggers} bands={[[130, 5, "#4a4d5a"], [135, 7, WHITE], [137, 1.5, accent]]} shoe={{ kind: "slide", color: accent }} />
      <Leg lower={joggers} bands={[[130, 5, "#4a4d5a"], [135, 7, WHITE], [137, 1.5, accent]]} shoe={{ kind: "slide", color: accent }} />
      <Torso fill={hoodie}>
        <path d="M43 88 h15 l-1 11 h-14 z" fill={hoodieDark} {...ol(1.2)} />
        <text x="51" y="80" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize="7" fontWeight="700" fill={accent}>
          {"</>"}
        </text>
        <rect x="24" y="99" width="38" height="8" fill={hoodieDark} />
      </Torso>
      {/* Hood bunched behind the neck, drawstrings, headphones resting on it */}
      <path d="M25 70 q-1 -14 13 -13 l-3 13 z" fill={hoodieDark} {...OL} />
      <path d="M47 61 v11 M51.5 61 v9.5" stroke={WHITE} strokeWidth="1.3" strokeLinecap="round" />
      <Head skin={skin}>
        {/* Beanie with a pom */}
        <path d="M24 33 q-1 -20 19 -20 q19 0 19.5 17 z" fill={beanie} {...OL} />
        <rect x="22.5" y="28" width="41" height="7" rx="2" fill={beanieDark} {...OL} />
        <path d="M27 29 v5 M31 29 v5 M35 29 v5 M39 29 v5 M43 29 v5 M47 29 v5 M51 29 v5 M55 29 v5 M59 29 v5" stroke="#000" strokeOpacity="0.2" strokeWidth="1" />
        <circle cx="38" cy="11" r="4.5" fill={beanie} {...OL} />
        <circle cx="36.5" cy="9.5" r="1.5" fill={WHITE} opacity="0.4" />
        <path d="M25 38 q-2 5 2 9" fill="none" stroke={hairColor} strokeWidth="3" />
        {/* Tired eyes behind round glasses lit by the screen */}
        <path d="M50 38 q3 -1.6 6 0" fill="none" stroke="#141418" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M50 41.5 q3 1.2 6 0" fill="none" stroke="#b07a4a" strokeWidth="1.1" />
        <circle cx="53" cy="38" r="5.8" fill="#9EC9FF" fillOpacity="0.28" stroke="#141418" strokeWidth="1.8" />
        <path d="M50.5 35 l3 -1.5" stroke={WHITE} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M47.2 37.5 h-10" stroke="#141418" strokeWidth="1.6" />
        <path d="M53 47.5 q3.5 1.5 6.5 -1" fill="none" stroke="#141418" strokeWidth="1.6" strokeLinecap="round" />
      </Head>
      <path d="M32 59 q11 9 24 0" fill="none" stroke="#141418" strokeWidth="3" />
      <ellipse cx="56" cy="59" rx="3.2" ry="4.2" fill={accent} {...ol(1.2)} />
      {/* Arms out, holding an open laptop covered in stickers */}
      <Arm still skin={hoodie} hand={skin} rotate={-72} bands={[[90, 4, hoodieDark]]} />
      <g>
        <path d="M50 79 h29" stroke={SILVER} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M50 79 h29" stroke={OUTLINE} strokeWidth="0.8" />
        <path d="M76 78 l5 -26 h-21 l-5 26 z" fill={SILVER} {...OL} />
        <path d="M74 75.5 l4 -20.5 h-15.5 l-4 20.5 z" fill="#0E1A2B" />
        <g className="hide-on-pose">
          <path d="M63 60 h7 M62 64 h10 M61 68 h6 M60.5 72 h9" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M70.5 64 h2" stroke="#2BD97C" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M68.5 68 h3" stroke="#FFC83D" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </g>
      <text className="code-puff" x="66" y="46" fontFamily="'JetBrains Mono', monospace" fontSize="8" fontWeight="700" fill={accent}>
        {"</>"}
      </text>
      <g className="fx">
        <text x="68.5" y="66" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize="10" fontWeight="700" fill="#2BD97C">
          ✓
        </text>
        <text x="67.5" y="72.5" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize="4.2" fontWeight="700" fill="#2BD97C">
          shipped
        </text>
        {[
          [56, "#FFC83D", 0],
          [64, "#2BD97C", 0.2],
          [72, "#FF5FB0", 0.4],
          [60, "#8AB4FF", 0.6],
          [76, "#FFC83D", 0.8],
        ].map(([x, c, d]) => (
          <rect key={x} className="fx-confetti" x={x} y="30" width="3" height="4.5" rx="0.6" fill={c} style={{ animationDelay: `${d}s` }} />
        ))}
      </g>
    </g>
  );
};

const MovieFan = ({ skin = "#A86B3C", shirt = "#E63946", shirtDark = "#c22d39", border = "#2A9D8F", flower = "#FFD166" }) => {
  const lungi = "#F3EEDC";
  return (
    <g>
      <Arm back skin={skin} sleeve={shirt} sleeveTo={80} bands={[[78, 3, shirtDark], [91, 3, GOLD]]} />
      <Leg back lower={skin} upper={lungi} upperTo={122} bands={[[116, 4, border], [120, 1.5, GOLD]]} shoe={{ kind: "chappal" }} />
      <Leg lower={skin} upper={lungi} upperTo={122} bands={[[116, 4, border], [120, 1.5, GOLD]]} shoe={{ kind: "chappal" }} />
      <Torso fill={shirt}>
        {[
          [32, 72],
          [44, 80],
          [52, 70],
          [36, 88],
          [50, 92],
          [30, 98],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="2.6" fill={flower} />
            <circle cx={x} cy={y} r="1" fill="#F77F00" />
          </g>
        ))}
        <path d="M42 58 l6.5 14 l6.5 -14 z" fill={skin} />
        <rect x="24" y="96" width="38" height="12" fill={lungi} />
        <path d="M24 97 h38" stroke={border} strokeWidth="1.5" />
      </Torso>
      {/* Lungi knot, open collar, gold chain */}
      <path d="M51 98 l4 5.5 l-4.5 1 z" fill={lungi} {...ol(1.1)} />
      <path d="M37 59 l7 11 l-9 -3 z M57 59 l-6 11 l8 -2 z" fill={shirtDark} {...ol(1.2)} />
      <path d="M41 61 q7.5 15 15 0" fill="none" stroke="#F4C430" strokeWidth="1.9" />
      <circle cx="48.5" cy="73.5" r="2.4" fill="#F4C430" {...ol(0.9)} />
      <Head skin={skin}>
        {/* A proper mass-hero quiff */}
        <path d="M23 36 q-5 -23 16 -27 q19 -4 26 9 q4 8 -4 10 q-8 -7 -20 -5 q-10 2 -18 13 z" fill="#2e2e3a" {...OL} />
        <path d="M33 16 q10 -6 22 -1 M36 21 q8 -3 16 0" fill="none" stroke="#8a8aa0" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M33 34 v11" stroke="#2e2e3a" strokeWidth="3" strokeLinecap="round" />
        <path d="M50 52 q6 3 11 -2 q-1 -4 -5 -3 z" fill="#111116" opacity="0.25" />
        {/* Aviators */}
        <path d="M46.5 31.5 h13 q2.2 0 1.6 3.2 q-1 6.5 -7.3 6.5 q-5.6 0 -6.8 -5.6 z" fill="#18181f" stroke={GOLD} strokeWidth="1.4" />
        <path d="M49.5 33.5 l3.5 4" stroke={WHITE} strokeWidth="1.2" opacity="0.6" strokeLinecap="round" />
        <path d="M46.5 33 h-9.5" stroke={GOLD} strokeWidth="1.4" />
        {/* Thick mustache and a smirk */}
        <path d="M49 44.5 q6 -4 13 -0.5 q1.8 3.6 -3.2 2.6 q-3.2 -1 -5.8 0 q-4 1.4 -4 -2.1 z" fill="#1d1d24" {...ol(0.8)} />
        <path d="M53 49 q3.2 1.4 6.4 -0.8" fill="none" stroke="#141418" strokeWidth="1.6" strokeLinecap="round" />
      </Head>
      {/* Popcorn bucket */}
      <Arm still skin={skin} sleeve={shirt} sleeveTo={80} rotate={-55} bands={[[78, 3, shirtDark], [91, 3, GOLD]]} />
      <g>
        <path d="M58 70 q3 -8 7 -3 q3 -6 7 0 q4 -4 5 3 z" fill="#FFE7A3" {...ol(1.2)} />
        <path d="M57 70 l3 22 h14 l3 -22 z" fill={WHITE} {...OL} />
        <path d="M62 70 l1.5 22 M67 70 v22 M72 70 l-1.5 22" stroke="#E63946" strokeWidth="2.6" />
        <path d="M57 70 l3 22 h14 l3 -22 z" fill="none" {...OL} />
      </g>
      <circle className="popcorn" cx="67" cy="62" r="2.2" fill="#FFE7A3" {...ol(0.8)} />
      <g className="fx">
        {[
          [-14, -26, 0],
          [-4, -34, 0.12],
          [8, -30, 0.24],
          [16, -20, 0.36],
          [-20, -14, 0.48],
        ].map(([dx, dy, d]) => (
          <circle
            key={`${dx}`}
            className="fx-pop"
            cx="67"
            cy="64"
            r="2.4"
            fill="#FFE7A3"
            {...ol(0.8)}
            style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, animationDelay: `${d}s` }}
          />
        ))}
      </g>
    </g>
  );
};

const KIND = { ranger: AnyRanger, baller: Baller, footballer: Footballer, coder: Coder, fan: MovieFan };

// lane: where the walker starts on the loop: 0 = front half, 1 = back half
// dur = seconds to cross once; at = how far along that half it starts (0..1)
// wide: only on screens wider than a phone, so small screens stay uncluttered
// says: every walker has their own lines; clicking cycles through them.
// Looks, kits and speeds are varied on purpose so the gaps keep shifting.
const CROWD = [
  { kind: "ranger", id: "red", lane: 0, dur: 34, at: 0.0, says: ["It's morphin' time!", "Tyrannosaurus!"] },
  { kind: "baller", lane: 0, dur: 30, at: 0.071, team: "lakers", says: ["Splash.", "Mamba mentality"] },
  { kind: "footballer", lane: 0, dur: 31, at: 0.143, kit: "real", captain: true, says: ["Hala Madrid!", "Captain's armband, captain's rules"] },
  { kind: "ranger", season: "spd", id: "blue", num: 2, lane: 0, dur: 33, at: 0.214, says: ["SPD, Emergency!", "Badge number 2, reporting"] },
  { kind: "coder", lane: 0, dur: 40, at: 0.286, says: ["Works on my machine", "Shipped to prod. On a Friday."] },
  { kind: "footballer", lane: 0, dur: 29, at: 0.357, kit: "brazil", skin: "#8D5524", hairStyle: "curls", hairColor: "#1f1a17", boots: "#00B2FF", mouth: "grin", wide: true, says: ["Joga bonito", "Samba in my boots"] },
  { kind: "ranger", season: "jungle", id: "red", animal: "tiger", lane: 0, dur: 32, at: 0.429, says: ["Spirit of the Tiger!", "Rrrrawr. Feel the fury."] },
  { kind: "baller", lane: 0, dur: 32, at: 0.5, team: "bulls", skin: "#5C3A21", hairStyle: "bald", num: 23, band: false, mouth: "grin", kicks: "#16161c", wide: true, says: ["Six rings energy", "Was that a fadeaway?"] },
  { kind: "fan", lane: 0, dur: 38, at: 0.571, says: ["Interval bang!", "First day, first show"] },
  { kind: "ranger", id: "green", lane: 0, dur: 33, at: 0.643, wide: true, says: ["Dragonzord, rise!", "Has anyone seen my flute?"] },
  { kind: "footballer", lane: 0, dur: 30, at: 0.714, kit: "india", skin: "#A86B3C", hairStyle: "fade", hairColor: "#16161c", boots: "#FF8A1F", beard: true, mouth: "smile", says: ["Blue Tigers!", "Chhetri would've scored that"] },
  { kind: "ranger", season: "mystic", id: "red", creature: "phoenix", lane: 0, dur: 35, at: 0.786, says: ["Magical source, Mystic Force!", "Phoenix fire, coming through"] },
  { kind: "baller", lane: 0, dur: 31, at: 0.857, team: "heat", skin: "#3B2219", hairStyle: "cornrows", hairColor: "#16161c", num: 3, mouth: "tongue", kicks: "#E0263A", wide: true, says: ["Heat check!", "Ankles? Broken."] },
  { kind: "footballer", lane: 0, dur: 28, at: 0.929, kit: "real", skin: "#5C3A21", hairStyle: "mohawk", hairColor: "#16161c", boots: "#E63946", mouth: "grin", wide: true, says: ["Siuuu!", "Top bins, every time"] },

  { kind: "ranger", id: "white", lane: 1, dur: 48, at: 0.0, says: ["Tigerzord, ready!", "Saba says hi"] },
  { kind: "footballer", lane: 1, dur: 44, at: 0.083, kit: "real", skin: "#F1C27D", hairStyle: "long", hairColor: "#C9A15B", boots: "#FF6B35", mouth: "smile", wide: true, says: ["¡Vamos!", "Champions League nights"] },
  { kind: "ranger", season: "ninja", id: "blue", lane: 1, dur: 45, at: 0.167, says: ["Power of water!", "Now you see me... ninja smoke"] },
  { kind: "baller", lane: 1, dur: 46, at: 0.25, team: "celtics", skin: "#E0AC69", hairStyle: "buzz", hairColor: "#6b4423", num: 0, band: false, beard: true, mouth: "smile", kicks: WHITE, says: ["Swish!", "Boxing out the bugs"] },
  { kind: "ranger", id: "black", lane: 1, dur: 47, at: 0.333, says: ["Mastodon!", "Black goes with everything"] },
  { kind: "ranger", season: "spd", id: "yellow", num: 4, lane: 1, dur: 44, at: 0.417, wide: true, says: ["Judgment time!", "Case closed."] },
  { kind: "footballer", lane: 1, dur: 43, at: 0.5, kit: "real", skin: "#E0AC69", hairStyle: "fade", hairColor: "#2B1B12", boots: "#FFD23F", beard: true, says: ["Nutmeg incoming", "Five-a-side tonight?"] },
  { kind: "ranger", season: "mystic", id: "green", creature: "minotaur", lane: 1, dur: 46, at: 0.583, says: ["Galwit Mysto Ranger!", "Minotaur strength!"] },
  { kind: "baller", lane: 1, dur: 45, at: 0.667, team: "warriors", skin: "#C68642", hairStyle: "afro", hairColor: "#2a2420", num: 30, mouth: "grin", kicks: "#FFC72C", wide: true, says: ["Night night.", "From way downtown"] },
  { kind: "ranger", season: "jungle", id: "purple", animal: "wolf", lane: 1, dur: 47, at: 0.75, wide: true, says: ["Spirit of the Wolf!", "Lone wolf, team player"] },
  { kind: "fan", lane: 1, dur: 50, at: 0.833, skin: "#8D5524", shirt: "#3A86FF", shirtDark: "#2a6ad1", flower: WHITE, border: "#E63946", wide: true, says: ["Whistle podu!", "Mass scene loading..."] },
  { kind: "ranger", season: "ninja", id: "yellow", lane: 1, dur: 44, at: 0.917, wide: true, says: ["Power of air!", "Ninja Storm, Ranger form!"] },
];

// Clip shapes shared by every figure (same geometry, so one copy serves them all)
const SharedDefs = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="pp-torso">
        <path d="M27 70 q0 -10 10 -10 h8 q11 0 12 10 l1 26 q0 8 -8 8 h-15 q-8 0 -8 -8 z" />
      </clipPath>
      <clipPath id="pp-leg">
        <rect x="34.5" y="98" width="11" height="44" rx="5.5" />
        <path d="M31 134 h15 v6 q12 0 13 9 v7 h-28 z" />
      </clipPath>
      <clipPath id="pp-arm">
        <rect x="35.5" y="64" width="9" height="34" rx="4.5" />
        <circle cx="40.5" cy="100" r="5.2" />
      </clipPath>
    </defs>
  </svg>
);

const SEASON_NAME = { mmpr: "Mighty Morphin", spd: "SPD", jungle: "Jungle Fury", ninja: "Ninja Storm", mystic: "Mystic Force" };
const SITE_COLORS = ["red", "blue", "black", "white", "green"];

const Walker = ({ w, i }) => {
  const { morphTo } = useRanger();
  const [line, setLine] = useState(0);
  const Figure = KIND[w.kind];
  const { says } = w;
  const name = w.kind === "ranger" ? `${SEASON_NAME[w.season || "mmpr"]} ${w.id[0].toUpperCase()}${w.id.slice(1)} Ranger` : w.kind;

  const onClick = () => {
    if (w.kind === "ranger" && SITE_COLORS.includes(w.id)) morphTo(w.id);
    setLine((n) => (n + 1) % says.length);
  };

  return (
    <div
      className={`walker-track${w.wide ? " walker-wide" : ""}`}
      style={{
        // One lap is a front crossing plus a back one. The back-lane walkers were tuned
        // slower for the old far lane, so scale them to the same pace as everyone else.
        "--dur": `${(w.lane ? w.dur * 0.68 : w.dur) * 2}s`,
        "--at": -(w.lane + w.at) / 2,
        "--step": `${0.62 + (i % 3) * 0.06}s`,
      }}
    >
      <button type="button" className="walker" onClick={onClick} aria-label={`${name}: ${says[line]}`}>
        <span className="walker-bubble" aria-hidden="true">
          {says[line]}
        </span>
        <svg viewBox="0 0 80 160" className="walker-body" aria-hidden="true">
          <Figure {...w} />
        </svg>
      </button>
    </div>
  );
};

const FooterParade = () => {
  const ref = useRef(null);
  const [paused, setPaused] = useState(true);

  // Only animate while the footer is on screen
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <footer ref={ref} className="parade relative mt-8" data-paused={paused || undefined}>
      <SharedDefs />
      {/* contain: the walkers' per-frame SVG work stays inside this box and never touches page layout */}
      {/* contain: the walkers' per-frame SVG work stays inside this box and never touches page layout */}
      <div className="relative h-[230px] overflow-hidden [contain:strict] sm:h-[290px] lg:h-[330px]">
        {/* The sign-off, set huge and faded behind the walkers */}
        <div className="pointer-events-none absolute inset-x-0 top-5 z-0 select-none px-4 text-center sm:top-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-haze/70 sm:text-xs">
            © {new Date().getFullYear()} Ravi Teeja K
          </p>
          <p className="parade-signoff mt-2 font-display uppercase leading-[0.86] tracking-[0.01em]">
            <span className="block">Morphed, suited up,</span>
            <span className="block">still trying to nutmeg you</span>
          </p>
        </div>
        <div
          className="absolute inset-x-0 bottom-0 h-[150px]"
          style={{ background: "radial-gradient(ellipse 60% 100% at 50% 100%, rgb(var(--line) / 0.06), transparent 70%)" }}
        />
        <div className="absolute inset-x-0 bottom-[8px] h-px bg-line/10" />
        {CROWD.map((w, i) => (
          <Walker key={i} w={w} i={i} />
        ))}
      </div>
    </footer>
  );
};

export default FooterParade;
