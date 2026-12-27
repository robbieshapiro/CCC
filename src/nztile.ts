// The New Zealand Invitational's tile on home: a small scene along the top of it, moving gently (Dec 27, Robbie). Noon on
// the islands: a boat crossing, gulls, the flag on the island green, sheep grazing, and a dolphin that jumps now and
// then. All drawn here, moved with CSS only (style.css, "New Zealand's tile"), and still when a phone asks for less motion.
const gull = (x: number, y: number, s: number, n: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="nz-gull g${n}" d="M-9 0 Q-5 -6 0 0 Q5 -6 9 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>`;
const sheep = (x: number, y: number, s: number, n: number) =>
  `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})"><path d="M-3 3 V7 M3 3 V7" stroke="#2b2b2b" stroke-width="1.4"/><ellipse rx="6.4" ry="4.4" fill="#fffdf6"/><circle cx="-3" cy="-2.6" r="2.6" fill="#fffdf6"/><circle cx="2" cy="-3" r="2.8" fill="#fffdf6"/><ellipse class="nz-graze s${n}" cx="7" cy="0" rx="2.2" ry="2.8" fill="#2b2b2b"/></g>`;
// a pohutukawa in its summer red
const tree = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q1 -6 -2 -11 M0 -5 L5 -11" stroke="#5a3b26" stroke-width="2" fill="none"/><ellipse cy="-15" rx="13" ry="7" fill="#2c6b3c"/><circle cx="-7" cy="-17" r="4.6" fill="#d8323a"/><circle cx="1" cy="-20" r="5.2" fill="#e5424a"/><circle cx="8" cy="-16" r="4.4" fill="#c92a33"/></g>`;
const swell = (y: number, c: string, o: number) => {
  let d = `M-60 ${y}`;
  for (let x = -60; x < 480; x += 30) d += ` q7.5 -5 15 0 t15 0`;
  return `<path d="${d} V190 H-60 Z" fill="${c}" fill-opacity="${o}"/>`;
};

export const nzScene = () => `<div class="nz-scene" aria-hidden="true"><svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice">
  <defs>
    <linearGradient id="nz-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8fd6"/><stop offset="0.6" stop-color="#9bd9ee"/><stop offset="0.75" stop-color="#fdf0c8"/></linearGradient>
    <linearGradient id="nz-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25b7c4"/><stop offset="1" stop-color="#0e7f9d"/></linearGradient>
    <linearGradient id="nz-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dfae"/><stop offset="1" stop-color="#c79a5c"/></linearGradient>
    <radialGradient id="nz-sun"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.28" stop-color="#ffe796"/><stop offset="1" stop-color="#ffe796" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="400" height="180" fill="url(#nz-sky)"/>
  <circle class="nz-sun" cx="92" cy="46" r="52" fill="url(#nz-sun)"/><circle cx="92" cy="46" r="13" fill="#fffdf0"/>
  <g class="nz-cloud" fill="#fff" fill-opacity="0.85"><ellipse cx="230" cy="34" rx="30" ry="7"/><ellipse cx="218" cy="28" rx="14" ry="8"/><ellipse cx="240" cy="27" rx="17" ry="9"/></g>
  <path d="M-10 122 L30 96 L58 106 L96 78 L112 84 L150 104 L196 88 L238 110 L290 92 L330 104 L372 84 L410 100 V124 Z" fill="#5f9fb8"/>
  <path d="M86 86 L96 78 L112 84 L104 88 L98 85 L92 90 Z M362 90 L372 84 L384 90 L375 92 Z" fill="#fff" fill-opacity="0.85"/>
  <path d="M-10 122 Q40 104 92 114 T200 112 T300 114 T410 110 V126 H-10 Z" fill="#4c9a6d"/>
  <rect y="120" width="400" height="60" fill="url(#nz-sea)"/>
  <g class="nz-boat"><path d="M-9 0 H11 L7 5 H-6 Z" fill="#fff"/><path d="M0 -1 V-24 L13 -3 Z" fill="#fffaf0"/><path d="M-1.5 -3 V-20 L-9 -3 Z" fill="#ff6b4a"/></g>
  <g class="nz-swell w1">${swell(134, '#1fa5b8', 0.6)}</g>
  <g class="nz-dolphin"><path d="M-15 4 C-9 -8 6 -9 15 1 C17 2 20 2 20 4 C15 6 9 4 4 3 C-3 2 -9 5 -13 8 C-14 10 -19 13 -22 11 C-19 9 -18 7 -15 4 Z M1 -6 C2 -11 5 -13 8 -13 C6 -10 7 -7 8 -5 Z" fill="#33536b"/><path d="M12 3 C6 4 0 1 -7 4 C0 5 6 6 12 3 Z" fill="#d9e6ea"/></g>
  <g class="nz-swell w2">${swell(150, '#138ea7', 0.75)}</g>
  <!-- the island green -->
  <path d="M232 170 L236 130 Q240 118 252 116 L266 108 H400 V180 H232 Z" fill="url(#nz-rock)"/>
  <path d="M252 170 L256 134 M284 176 L286 128 M322 176 L318 130 M360 176 L363 128" stroke="#a87b45" stroke-opacity="0.45" stroke-width="2.4" fill="none"/>
  <path d="M234 134 Q238 116 254 112 Q290 96 330 100 T410 92 V128 Q386 122 366 128 T322 127 T282 131 T234 134 Z" fill="#3f9c4c"/>
  <ellipse cx="308" cy="112" rx="38" ry="8" fill="#79cf6a"/>
  <ellipse cx="318" cy="113" rx="3.4" ry="1.2" fill="#174a2a"/>
  <path d="M318 113 V68" stroke="#fff" stroke-width="1.8"/>
  <path class="nz-flag" d="M318 68 Q327 64 334 69 T348 69 V81 Q341 85 334 81 T318 82 Z" fill="#ffb627"/>
  ${tree(368, 108, 1.15)}${tree(388, 104, 0.9)}${tree(262, 118, 0.7)}
  ${sheep(352, 119, 0.8, 1)}${sheep(276, 121, -0.75, 2)}${sheep(382, 117, 0.7, 3)}
  <path class="nz-foam" d="M226 170 q7 -7 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
  <g class="nz-swell w3">${swell(172, '#0f6f8f', 0.9)}</g>
  ${gull(150, 40, 0.8, 1)}${gull(172, 52, 0.6, 2)}${gull(282, 52, 0.7, 3)}
</svg></div>`;
