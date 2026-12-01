#!/usr/bin/env node
/**
 * generate-avatar.js
 * Generates a stylised portrait avatar as a standalone SVG. No dependencies.
 *
 * Usage:  node scripts/generate-avatar.cjs [output.svg] [seed]
 *   output.svg  default: assets/images/avatar.svg
 *   seed        default: 7 (changes the random hair/beard strand pattern)
 *
 * (.cjs because scripts/package.json sets "type": "module".)
 */
const fs = require("fs");
const path = require("path");

const outFile = process.argv[2] || path.join(__dirname, "..", "assets", "images", "avatar.svg");
const seed = Number(process.argv[3]) || 7;

// Small seeded PRNG so the output is reproducible.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(seed);
const uniform = (a, b) => a + rand() * (b - a);
const choice = (arr) => arr[Math.floor(rand() * arr.length)];

function strands(n, region, colors, opts) {
  const { w = [1.6, 3.0], length = [16, 34], op = [0.25, 0.6], angle } = opts;
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 500) {
    const x = uniform(120, 400), y = uniform(60, 420);
    if (!region(x, y)) continue;
    const a = angle(x, y) + uniform(-0.3, 0.3);
    const L = uniform(length[0], length[1]);
    const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
    const cx = (x + x2) / 2 + uniform(-4, 4), cy = (y + y2) / 2 + uniform(-4, 4);
    out.push(
      `<path d="M${x.toFixed(0)} ${y.toFixed(0)} Q${cx.toFixed(0)} ${cy.toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}" ` +
      `stroke="${choice(colors)}" stroke-width="${uniform(w[0], w[1]).toFixed(1)}" ` +
      `opacity="${uniform(op[0], op[1]).toFixed(2)}" fill="none" stroke-linecap="round"/>`
    );
  }
  return out.join("\n");
}

const inHair = (x, y) =>
  x > 160 && x < 354 && y > 84 && y < 200 &&
  ((x - 256) / 104) ** 2 + ((y - 190) / 108) ** 2 < 1 &&
  y < 168 - 14 * Math.cos((x - 256) / 40);
const hairAngle = (x) => -Math.PI / 2 + (x - 256) / 260 + 0.55;

const inBeard = (x, y) =>
  x > 190 && x < 322 && y > 304 && y < 381 &&
  ((x - 256) / 70) ** 2 + ((y - 306) / 84) ** 2 < 1;
const beardAngle = (x) => Math.PI / 2 + (256 - x) / 500;

const hair_strands = strands(70, inHair, ["#9a968f", "#b3afa8", "#4f4b46", "#66625c"],
  { w: [1.4, 2.6], length: [20, 44], angle: hairAngle });
const beard_strands = strands(95, inBeard, ["#e6e3dd", "#8c8880", "#a7a39b", "#f2f0ea"],
  { w: [1.2, 2.2], length: [10, 22], op: [0.3, 0.65], angle: beardAngle });

let knit = "";
for (let y = 400; y < 520; y += 14)
  for (let x = 0; x < 520; x += 12) knit += `<path d="M${x} ${y} l6 8 l6 -8" />`;

let freckles = "";
for (let i = 0; i < 4; i++) {
  freckles +=
    `<circle cx="${uniform(176, 206).toFixed(0)}" cy="${uniform(240, 282).toFixed(0)}" r="${uniform(1.2, 2.4).toFixed(1)}" fill="#b9775f" opacity=".28"/>` +
    `<circle cx="${uniform(306, 338).toFixed(0)}" cy="${uniform(240, 282).toFixed(0)}" r="${uniform(1.2, 2.4).toFixed(1)}" fill="#b9775f" opacity=".28"/>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024">
<defs>
  <clipPath id="circ"><circle cx="256" cy="256" r="256"/></clipPath>
  <radialGradient id="bg" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="#86a7ca"/><stop offset="1" stop-color="#4c6f98"/></radialGradient>
  <linearGradient id="skin" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="#efcab2"/><stop offset=".6" stop-color="#e6bba1"/><stop offset="1" stop-color="#d7a68c"/></linearGradient>
  <linearGradient id="neck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98a73"/><stop offset=".5" stop-color="#d4a58b"/><stop offset="1" stop-color="#d7a68c"/></linearGradient>
  <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a756d"/><stop offset="1" stop-color="#47433e"/></linearGradient>
  <linearGradient id="beard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9a59d"/><stop offset=".55" stop-color="#c4c1ba"/><stop offset="1" stop-color="#d9d6cf"/></linearGradient>
  <linearGradient id="sweater" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a958e"/><stop offset="1" stop-color="#77726b"/></linearGradient>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <clipPath id="faceClip"><path d="M160 214 C158 148 198 110 256 110 C314 110 354 148 352 214 C353 262 348 298 332 328 C314 360 288 384 256 386 C224 384 198 360 180 328 C164 298 159 262 160 214 Z"/></clipPath>
  <clipPath id="beardClip"><path id="beardShape" d="M161 262 C162 332 204 386 256 394 C308 386 350 332 351 262 C344 288 326 304 304 306 C290 298 222 298 208 306 C186 304 168 288 161 262 Z"/></clipPath>
  <clipPath id="hairClip"><path id="hairShape" d="M150 236 C136 156 172 88 254 84 C336 80 376 140 362 236 C358 208 350 184 338 168 C326 156 312 150 300 150 C276 160 238 158 212 152 C196 156 184 168 176 184 C164 202 156 216 150 236 Z"/></clipPath>
  <clipPath id="eyeL"><path d="M198 233 Q220 218 243 233 Q221 246 198 233 Z"/></clipPath>
  <clipPath id="eyeR"><path d="M269 233 Q292 218 314 233 Q291 246 269 233 Z"/></clipPath>
  <clipPath id="sw"><path d="M28 512 C42 440 118 404 206 394 L306 394 C394 404 470 440 484 512 Z"/></clipPath>
</defs>
<g clip-path="url(#circ)">
<rect width="512" height="512" fill="url(#bg)"/>
<!-- soft window light -->
<ellipse cx="120" cy="120" rx="150" ry="110" fill="#ffffff" opacity=".10" filter="url(#soft)"/>

<!-- sweater -->
<path d="M28 512 C42 440 118 404 206 394 L306 394 C394 404 470 440 484 512 Z" fill="url(#sweater)"/>
<g clip-path="url(#sw)"><g stroke="#5f5a54" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round" stroke-linejoin="round">${knit}</g>
<ellipse cx="400" cy="470" rx="90" ry="60" fill="#000" opacity=".12" filter="url(#soft)"/></g>
<!-- neck -->
<path d="M210 322 L204 408 Q256 444 308 408 L302 322 Z" fill="#d6a68b"/>
<path d="M210 322 L204 408 Q256 444 308 408 L302 322 Z" fill="#8f5f4b" opacity=".25"/>
<ellipse cx="256" cy="372" rx="62" ry="30" fill="#6e4636" opacity=".35" filter="url(#soft)"/>
<!-- plaid shirt collar -->
<path d="M198 392 L256 448 L228 490 L178 426 Z" fill="#8f2f3d"/>
<path d="M314 392 L256 448 L284 490 L334 426 Z" fill="#7c2735"/>
<path d="M205 398 L246 436 M222 408 L240 430 M306 398 L266 436 M292 410 L274 430" stroke="#5e1a26" stroke-width="3" opacity=".6"/>
<path d="M190 420 L232 462 M300 462 L330 420" stroke="#c9565f" stroke-width="2.5" opacity=".5"/>
<!-- sweater stand collar -->
<path d="M178 426 C170 392 188 372 210 364 L210 404 Z" fill="#8a857e"/>
<path d="M334 426 C342 392 324 372 302 364 L302 404 Z" fill="#706b64"/>

<!-- ears -->
<g>
<ellipse cx="156" cy="250" rx="15" ry="28" fill="#dcae93"/><path d="M155 238 Q148 250 156 264" stroke="#b27b64" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
<ellipse cx="356" cy="250" rx="15" ry="28" fill="#d19f85"/><path d="M357 238 Q364 250 356 264" stroke="#a06f59" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
</g>

<!-- face -->
<path d="M160 214 C158 148 198 110 256 110 C314 110 354 148 352 214 C353 262 348 298 332 328 C314 360 288 384 256 386 C224 384 198 360 180 328 C164 298 159 262 160 214 Z" fill="url(#skin)"/>
<!-- subtle shading: right side of face and under-brow -->
<path d="M352 214 C353 262 348 298 330 326 C318 342 304 354 290 361 C320 320 330 270 322 190 C336 172 346 190 352 214 Z" fill="#a8745c" opacity=".22"/>
<ellipse cx="196" cy="274" rx="26" ry="18" fill="#d9776b" opacity=".10" filter="url(#soft2)"/>
<ellipse cx="318" cy="274" rx="26" ry="18" fill="#d9776b" opacity=".09" filter="url(#soft2)"/>
<ellipse cx="255" cy="252" rx="6" ry="24" fill="#fff" opacity=".2" filter="url(#soft2)"/>
<ellipse cx="236" cy="152" rx="42" ry="13" fill="#fff" opacity=".16" filter="url(#soft2)"/>
<ellipse cx="200" cy="262" rx="18" ry="8" fill="#fff" opacity=".13" filter="url(#soft2)"/>
<ellipse cx="312" cy="262" rx="18" ry="8" fill="#fff" opacity=".09" filter="url(#soft2)"/>
${freckles}

<!-- forehead lines -->
<path d="M208 176 Q256 166 304 176 M214 190 Q256 182 298 190" stroke="#b27b64" stroke-width="3" fill="none" stroke-linecap="round" opacity=".07"/>

<!-- eyes -->
<g>
<path d="M198 233 Q220 218 243 233 Q221 246 198 233 Z" fill="#f6f2ec"/>
<g clip-path="url(#eyeL)"><circle cx="222" cy="232" r="10" fill="#7e9cb2"/><circle cx="222" cy="232" r="10" fill="none" stroke="#4f6a80" stroke-width="2"/><circle cx="222" cy="232" r="4" fill="#1a232d"/><circle cx="225" cy="229" r="2" fill="#fff" opacity=".85"/><rect x="190" y="214" width="62" height="10" fill="#000" opacity=".12"/></g>
<path d="M269 233 Q292 218 314 233 Q291 246 269 233 Z" fill="#f6f2ec"/>
<g clip-path="url(#eyeR)"><circle cx="290" cy="232" r="10" fill="#7e9cb2"/><circle cx="290" cy="232" r="10" fill="none" stroke="#4f6a80" stroke-width="2"/><circle cx="290" cy="232" r="4" fill="#1a232d"/><circle cx="293" cy="229" r="2" fill="#fff" opacity=".85"/><rect x="262" y="214" width="62" height="10" fill="#000" opacity=".12"/></g>
<!-- heavy upper lids and creases -->
<path d="M197 233 Q220 215 244 233" stroke="#5b4036" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".85"/>
<path d="M268 233 Q292 215 315 233" stroke="#5b4036" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".85"/>
<path d="M200 224 Q220 206 242 223 M270 223 Q292 206 312 224" stroke="#a9745d" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
<!-- under-eye bags -->
<path d="M202 247 Q221 256 240 247 M272 247 Q291 256 311 247" stroke="#a9745d" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".16"/>
<!-- crow's feet -->
<path d="M193 231 L181 226 M193 236 L180 238 M319 231 L331 226 M319 236 L332 238" stroke="#a9745d" stroke-width="2" stroke-linecap="round" opacity=".1"/>
</g>

<!-- brows -->
<path d="M190 214 Q216 194 248 207" stroke="#77736d" stroke-width="7.5" fill="none" stroke-linecap="round" opacity=".95"/>
<path d="M192 211 Q216 194 244 204" stroke="#bdb9b2" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
<path d="M266 207 Q298 194 322 214" stroke="#77736d" stroke-width="7.5" fill="none" stroke-linecap="round" opacity=".95"/>
<path d="M270 204 Q298 194 320 211" stroke="#bdb9b2" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>

<!-- nose -->
<path d="M270 232 Q276 260 274 272" stroke="#a46e58" stroke-width="9" fill="none" stroke-linecap="round" opacity=".18" filter="url(#soft2)"/>
<path d="M252 236 Q248 262 246 272" stroke="#b27b64" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/>
<path d="M244 276 Q256 288 270 276" stroke="#a46e58" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
<ellipse cx="248" cy="279" rx="4.5" ry="2.6" fill="#7a4a3a" opacity=".55"/><ellipse cx="266" cy="279" rx="4.5" ry="2.6" fill="#7a4a3a" opacity=".55"/>
<path d="M241 266 Q235 280 247 285 M273 266 Q279 280 266 285" stroke="#b27b64" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".45"/>
<ellipse cx="258" cy="288" rx="22" ry="5" fill="#7a4a3a" opacity=".16" filter="url(#soft2)"/>
<!-- nasolabial lines -->
<path d="M234 286 Q222 304 226 326 M280 286 Q292 304 288 326" stroke="#a9745d" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".13"/>

<!-- beard -->
<g clip-path="url(#faceClip)"><path d="M161 262 C162 332 204 386 256 394 C308 386 350 332 351 262 C344 288 326 304 304 306 C290 298 222 298 208 306 C186 304 168 288 161 262 Z" fill="url(#beard)" opacity=".34"/></g>
<path d="M205 308 C203 346 228 379 256 384 C284 379 309 346 307 308 C296 318 216 318 205 308 Z" fill="url(#beard)" opacity=".93"/>
<g clip-path="url(#faceClip)">
${beard_strands}
</g>
<!-- mouth (under the mustache) -->
<path d="M231 325 Q243 311 256 316 Q269 311 281 325 Q269 335 256 335 Q243 335 231 325 Z" fill="#bf7b74"/>
<path d="M234 329 Q256 355 278 329 Q256 340 234 329 Z" fill="#d18f86"/>
<path d="M231 325 Q256 337 281 325" stroke="#774742" stroke-width="2.8" fill="none" stroke-linecap="round" opacity=".85"/>
<ellipse cx="256" cy="342" rx="11" ry="3" fill="#fff" opacity=".2" filter="url(#soft2)"/>
<ellipse cx="256" cy="316" rx="22" ry="4" fill="#4a2d28" opacity=".35" filter="url(#soft2)"/>
<!-- mustache (drapes over the upper lip and down around the mouth corners) -->
<path d="M214 305 C229 293 246 297 256 303 C266 297 283 293 298 305 C303 316 296 326 286 324 C277 318 266 313 256 313 C246 313 235 318 226 324 C216 326 209 316 214 305 Z" fill="#8f8a81"/>
<g fill="none" stroke-linecap="round">
<path d="M252 304 Q238 305 222 316 M248 308 Q236 311 226 321 M260 304 Q274 305 290 316 M264 308 Q276 311 286 321" stroke="#b9b4ab" stroke-width="1.9" opacity=".6"/>
<path d="M246 301 Q232 298 218 305 M266 301 Q280 298 294 305" stroke="#6b665e" stroke-width="2" opacity=".55"/>
<path d="M216 303 C232 293 246 297 256 303 C266 297 280 293 296 303" stroke="#c4c0b8" stroke-width="2.2" opacity=".55"/>
</g>

<!-- hair -->
<path d="M150 236 C136 156 172 88 254 84 C336 80 376 140 362 236 C358 208 350 184 338 168 C326 156 312 150 300 150 C276 160 238 158 212 152 C196 156 184 168 176 184 C164 202 156 216 150 236 Z" fill="url(#hair)"/>
<g clip-path="url(#hairClip)">
<path d="M150 150 C190 120 250 108 340 140 L360 90 L140 90 Z" fill="#c9c5be" opacity=".16"/>
${hair_strands}
</g>
<!-- stray flyaway hairs on crown -->
<path d="M236 88 Q232 74 224 70 M264 84 Q268 68 278 64 M296 92 Q306 80 316 80 M208 100 Q198 88 190 90" stroke="#aaa6a0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
<!-- hair shadow on forehead -->
<path d="M180 184 C200 158 238 164 298 154 C314 154 330 162 338 170 C320 176 300 172 270 178 C236 182 210 176 180 184 Z" fill="#6e4636" opacity=".12"/>
</g>
</svg>`;

fs.writeFileSync(outFile, svg);
console.log(`Wrote ${outFile} (seed ${seed})`);
