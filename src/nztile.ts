// The New Zealand Invitational's tile on home: a small scene along the top of it, moving gently (Dec 27, Robbie: kiwis
// and sheep, not dolphins). The Southern Alps under a long white cloud, a glacier-blue lake, green hills full of sheep,
// tree ferns round a green, and a kiwi with its chick rooting about in front. All drawn here, moved with CSS only
// (style.css, "New Zealand's tile"), and still when a phone asks for less motion. What moves is each its own small layer, so a
// phone slides it about without redrawing the picture (the first version was one big moving drawing, and scrolling stuck).
const sheep = (x: number, y: number, s: number, n = 0) =>
  `<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})"><path d="M-3.4 3 V8 M3.2 3 V8" stroke="#33302c" stroke-width="1.6"/><ellipse rx="7.2" ry="5" fill="#fbf8ee"/><circle cx="-4" cy="-2.8" r="3" fill="#fffdf6"/><circle cx="0" cy="-3.8" r="3.2" fill="#fffdf6"/><circle cx="4" cy="-2.8" r="2.8" fill="#fffdf6"/><g${n ? ` class="nz-graze s${n}"` : ''}><ellipse cx="8.4" cy="-1" rx="2.4" ry="3.2" fill="#33302c"/><path d="M6.6 -3 L4.8 -3.6" stroke="#33302c" stroke-width="1.4" stroke-linecap="round"/></g></g>`;
// a tree fern: a bare trunk and a crown of arching fronds
const fern = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q-2 -18 1 -34" stroke="#3b2c22" stroke-width="3.4" fill="none"/><g fill="none" stroke-linecap="round"><g stroke="#1f5a36" stroke-width="4"><path d="M1 -34 Q-12 -48 -27 -35"/><path d="M1 -34 Q14 -48 29 -35"/><path d="M1 -34 Q-6 -50 -18 -51"/><path d="M1 -34 Q8 -50 20 -51"/></g><g stroke="#3d8a4b" stroke-width="3"><path d="M1 -34 Q-9 -41 -20 -27"/><path d="M1 -34 Q11 -41 22 -27"/><path d="M1 -34 Q0 -48 1 -55"/></g></g></g>`;
// a kiwi: a round shaggy body, a small head and that long bill, which goes down into the grass
const kiwi =
  `<g class="nz-hop"><g class="nz-step a"><path d="M-3 9 L-1 17 M-1 17 l5 1 M-1 17 l3.5 -2" stroke="#c9a27a" stroke-width="1.8" stroke-linecap="round" fill="none"/></g><g class="nz-step b"><path d="M3 9 L4 17 M4 17 l5 1 M4 17 l3.5 -2" stroke="#b08a63" stroke-width="1.8" stroke-linecap="round" fill="none"/></g><path d="M-17 4 C-19 -8 -8 -15 3 -12 C11 -10 13 -2 10 5 C6 13 -13 14 -17 4 Z" fill="#6b4a30"/><path d="M-13 1 l-3 5 M-8 -6 l-4 7 M-7 3 l-3 6 M-1 -8 l-3 7 M0 1 l-3 7 M5 -4 l-2 6" stroke="#8d6845" stroke-width="1.5" stroke-linecap="round"/><g class="nz-peck"><path d="M2 -7 Q8 -17 14 -15 Q20 -13 17 -8 Q12 -2 6 -1 Z" fill="#7a5638"/><path d="M17.5 -11.5 Q27 -10 34 -2" stroke="#e8d3b0" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="14.6" cy="-11.6" r="1.25" fill="#17110c"/></g></g>`;
const layer = (cls: string, x: number, y: number, w: number, h: number, art: string) => `<svg class="${cls}" viewBox="${x} ${y} ${w} ${h}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${art}</svg>`;
const near = (x: number, y: number, s: number, n: number) => layer('', x - 16, y - 12, 32, 26, sheep(x, y, s, n));

export const nzScene = () => `<div class="nz-scene" aria-hidden="true"><div class="nz-stage">
  ${layer('', 0, 0, 400, 180, `<defs>
    <linearGradient id="nz-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6da7c9"/><stop offset="0.6" stop-color="#d3e6ea"/></linearGradient>
    <linearGradient id="nz-alp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b7488"/><stop offset="1" stop-color="#8fa9b4"/></linearGradient>
    <linearGradient id="nz-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9a3e"/><stop offset="1" stop-color="#245c36"/></linearGradient>
  </defs>
  <rect width="400" height="180" fill="url(#nz-sky)"/>
  <!-- the Southern Alps, Aoraki in the middle -->
  <path d="M-10 104 L22 62 L40 76 L70 40 L92 64 L112 50 L138 78 L176 18 L204 56 L222 44 L256 80 L286 48 L308 70 L338 36 L366 70 L384 58 L410 84 V108 H-10 Z" fill="url(#nz-alp)"/>
  <path d="M70 40 L92 64 L84 68 L77 60 L70 70 L62 60 L52 67 Z M176 18 L204 56 L196 62 L188 50 L180 66 L170 48 L162 60 L152 57 Z M22 62 L32 70 L24 74 L18 72 L8 81 Z M112 50 L126 65 L117 67 L110 60 L101 61 Z M286 48 L300 62 L292 68 L284 60 L274 66 Z M338 36 L356 58 L348 64 L340 54 L332 66 L320 58 Z M222 44 L238 60 L228 62 L220 56 L212 58 Z" fill="#fff"/>
  <path d="M176 18 L204 56 L222 82 L190 82 Z M338 36 L366 70 L350 86 Z M70 40 L92 64 L98 84 L78 80 Z" fill="#3f5a70" fill-opacity="0.22"/>`)}
  ${layer('nz-cloud', -40, 66, 480, 34, `<g fill="#fff"><path fill-opacity="0.9" d="M-40 82 Q-20 72 10 77 T70 75 T130 77 T190 73 T260 77 T330 74 T440 80 Q400 89 330 86 T190 88 T60 87 T-40 82 Z"/><path fill-opacity="0.55" d="M60 92 Q120 84 190 89 T330 88 Q290 97 200 95 T60 92 Z"/></g>`)}
  ${layer('', 0, 0, 400, 180, `<!-- the lake, glacier blue -->
  <path d="M-10 100 H410 V126 H-10 Z" fill="#5fc0c6"/>
  <g stroke="#e6fbf8" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.8"><path d="M96 108 h22 M150 105 h16 M190 111 h26 M128 114 h14 M238 107 h14"/></g>
  <!-- the hills -->
  <path d="M-10 106 Q30 88 74 99 Q112 108 150 122 L160 136 H-10 Z" fill="#7fb356"/>
  <path d="M230 124 Q290 92 344 94 T410 88 V140 H220 Z" fill="#86ba58"/>
  <path d="M-10 122 Q50 106 120 120 T250 124 T410 110 V182 H-10 Z" fill="#69a548"/>
  ${sheep(28, 104, 0.5)}${sheep(48, 103, 0.45)}${sheep(66, 106, -0.5)}${sheep(94, 112, 0.5)}${sheep(262, 113, -0.5)}${sheep(280, 106, 0.45)}${sheep(384, 97, -0.5)}
  ${sheep(22, 124, 0.8)}${sheep(56, 122, -0.75)}${sheep(82, 126, 0.85)}${sheep(128, 129, -0.75)}${sheep(196, 130, 0.75)}
  <!-- the green and its flag -->
  <ellipse cx="300" cy="124" rx="52" ry="9.5" fill="#a5dd79"/><ellipse cx="310" cy="124" rx="4" ry="1.4" fill="#1d4a28"/>
  <path d="M310 124 V72" stroke="#fff" stroke-width="2"/>
  
  ${fern(366, 134, 1.05)}${fern(390, 142, 1.35)}${fern(4, 142, 0.95)}
  <path d="M-10 146 Q70 130 160 143 T310 143 T410 136 V182 H-10 Z" fill="url(#nz-near)"/>
  <path d="M20 178 l-3 -9 M24 178 l1 -11 M28 178 l4 -8 M196 178 l-3 -8 M200 178 l1 -10 M204 178 l4 -8 M318 178 l-3 -9 M322 178 l1 -11 M326 178 l4 -8" stroke="#2f7a3f" stroke-width="2" stroke-linecap="round"/>`)}
  ${layer('nz-flag', 310, 66, 36, 24, `<path d="M311 72 Q320 68 327 73 T342 73 V86 Q335 90 327 86 T311 87 Z" fill="#17191c"/><path d="M317 82 Q322 74 336 77 M320 79 l-1 -3 M324 77.4 l-.6 -3 M328 76.6 l0 -2.8 M321 80 l3 2 M325 78.4 l2.6 2.4 M329 77.4 l2.4 2.4" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none"/>`)}
  ${near(238, 145, -1.1, 1)}${near(272, 148, 1.15, 3)}${near(338, 147, -1.15, 2)}
  ${layer('nz-kiwi chick', -22, -20, 60, 42, kiwi)}${layer('nz-kiwi', -22, -20, 60, 42, kiwi)}
</div></div>`;
