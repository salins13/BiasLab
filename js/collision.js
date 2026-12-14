export const collisionCues = {
  A: {wording:'bumped into', limit:30},
  B: {wording:'smashed into', limit:60}
};

// The two upper-lane cars follow mirrored paths. The lower car keeps moving.
const approachSeconds = 1.04;
const cycleSeconds = 3.2;
const burstSeconds = 0.55;
const freezeSeconds = approachSeconds + 0.1;
const approach = {start:12, end:178, y:110, duration:approachSeconds};
const passing = {start:4, end:340, y:170, duration:cycleSeconds};
const wheelRadius = 8.5;

// All tracks repeat on one SVG clock.
function loopTiming(...seconds) {
  const times = [0, ...seconds.map(s => Number((s / cycleSeconds).toFixed(8))), 1].join(';');
  return `dur="${cycleSeconds}s" keyTimes="${times}" calcMode="linear" repeatCount="indefinite"`;
}

function car(colour, motion, {start,end,y,duration} = approach) {
  const hold = duration < cycleSeconds;
  const distance = end - start;
  const angle = distance * 180 / (Math.PI * wheelRadius);
  const progress = motion ? 0 : Math.min(freezeSeconds / duration, 1);
  // Stop the wheels and the body together when the front bumpers meet.
  function track(type, from, to) {
    if (!motion) return '';
    const values = hold ? [from,to,to] : [from,to];
    return `<animateTransform attributeName="transform" type="${type}"
      values="${values.join(';')}" ${hold ? loopTiming(duration) : loopTiming()}/>`;
  }
  return `<g transform="translate(${start + distance * progress} ${y})">
    ${track('translate', `${start} ${y}`, `${end} ${y}`)}
    <ellipse cx="36" cy="34" rx="36" ry="3.6" fill="#203444" opacity=".42"/>
    <path d="M1 27V12Q1 8 6 8L15-5Q17-8 23-8H42Q47-8 50-4L60 8L68 10Q71 11 71 18V26Z"
      fill="${colour}" stroke="#142a3a" stroke-width="2" stroke-linejoin="round"/>
    <path d="M11 8L19-4H30V8ZM34-4H42Q45-4 47-1L55 8H34Z" fill="#223d50"/>
    <path d="M21-3H27L20 7H14ZM40-3H44L37 7H35Z" fill="#71929e" opacity=".6"/>
    <path d="M32 11V24M37 13H43" stroke="#253f4b" stroke-width="1.3"/>
    <path d="M3 13H8V18H3Z" fill="#b53532"/>
    <path d="M63 13H70V17H65Z" fill="#fff6c2"/>
    <path d="M0 24H72" stroke="#243a48" stroke-width="3"/>
    ${[14,56].map(x => `<g transform="translate(${x} 27)">
      <circle r="${wheelRadius}" fill="#122633"/>
      <circle r="4.8" fill="#d6e2e7"/>
      <g transform="rotate(${angle * progress})">
        ${track('rotate', 0, angle)}
        <path d="M0-4.1V4.1M-3.55-2.05L3.55 2.05M-3.55 2.05L3.55-2.05" stroke="#8299a6" stroke-width="1.4"/>
        <circle r="1.85" fill="#546e80"/>
      </g>
    </g>`).join('')}
  </g>`;
}

function crashStar(motion) {
  const burst = motion ? `
    <animate attributeName="opacity" begin="${approachSeconds}s"
      values="1;1;0;0" ${loopTiming(burstSeconds * 0.68, burstSeconds)}/>
    <animateTransform attributeName="transform" type="scale" begin="${approachSeconds}s"
      values=".48;1.12;1;1" ${loopTiming(burstSeconds * 0.18, burstSeconds * 0.35)}/>` : '';
  return `<g transform="translate(250 130)">
    <g opacity="${motion ? 0 : 1}">
      ${burst}
      <path d="M-3-39L5-17L23-31L16-10L38-9L20 3L35 20L12 15L10 38L-3 18L-20 32L-16 11L-39 7L-18-4L-32-23L-10-16Z"
        fill="#ffb12f" stroke="#582a1b" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-2-23L4-9L13-17L9-5L23-5L10 2L18 11L6 8L5 21L-2 10L-12 18L-9 6L-22 4L-9-2L-17-13L-5-9Z"
        fill="#fff8ca"/>
    </g>
  </g>`;
}

function pole(x) {
  return `<g transform="translate(${x} 0)">
    <ellipse cy="85" rx="11" ry="1.5" fill="#365e4c" opacity=".28"/>
    <path d="M-3 85L-1.85 7H1.85L3 85Z" fill="#576c73"/>
    <path d="M-2 84L-1.25 8" stroke="#85989b" stroke-width="1.55"/>
    <path d="M-10 16L0 26L10 16" stroke="#637b7d" stroke-width="1.9" fill="none"/>
    <path d="M-15 15H15" stroke="#46616b" stroke-width="3"/>
    <path d="M-12 15V10M12 15V10M0 8V4" stroke="#4d646d" stroke-width="1.9"/>
    <path d="M-14.6 10H-9.4M9.4 10H14.6M-2.6 4H2.6" stroke="#416372" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M-2.7 73H2.7M-2.7 76H2.7" stroke="#cfdddb" stroke-width="1.4"/>
  </g>`;
}

function speedSign(limit) {
  return `<g transform="translate(108 53)">
    <ellipse cy="33" rx="12" ry="1.8" fill="#406b58" opacity=".33"/>
    <path d="M0 8V33" stroke="#4c6068" stroke-width="5"/>
    <path d="M-1 8V33" stroke="#8ea3a6" stroke-width="1.6"/>
    <circle cy="1" r="24.2" fill="#40535c" opacity=".65"/>
    <circle r="24" fill="#fff"/>
    <circle r="21.35" stroke="#d73434" stroke-width="4.25" fill="#fff"/>
    <text y="9.5" font-family="Arial,Helvetica,sans-serif" text-anchor="middle"
      font-weight="bold" font-size="27" letter-spacing="-.7" fill="#182430">${limit}</text>
  </g>`;
}

export function collisionScene(showStar, motion) {
  const cue = collisionCues[showStar ? 'B' : 'A'];
  return `<rect width="500" height="230" fill="#dceef5"/>
    <path d="M0 77Q47 62 100 62T193 59Q238 46 277 63T371 61Q415 40 465 62Q483 70 500 70V106H0Z" fill="#b2cfc7"/>
    <path d="M0 68Q45 58 108 74T232 71T358 75T500 68V230H0Z" fill="#94b9a3"/>
    <path d="M0 82Q71 77 159 81T319 81T500 80V92H0Z" fill="#86aa91"/>
    <g stroke="#3d5863" stroke-width="1.12" opacity=".74" fill="none">
      <path d="M0 13.6Q10 12 20 10q73 15 146 0 73 15 146 0 73 15 146 0Q479 14.3 500 16.1"/>
      <path d="M0 8.8Q16 7 32 4q73 14 146 0 73 14 146 0 73 14 146 0Q485 7 500 8.6"/>
      <path d="M0 16.3Q22 14.5 44 10q73 15 146 0 73 15 146 0 73 15 146 0Q491 11.9 500 13.2"/>
    </g>
    ${[32,178,324,470].map(pole).join('')}
    ${speedSign(cue.limit)}
    <rect y="89" width="500" height="133" fill="#536675"/>
    <path d="M0 95H500M0 216H500" stroke="#fff" stroke-width="3"/>
    <path d="M0 155H500" stroke="#e7edf0" stroke-width="3" stroke-dasharray="22 14"/>
    ${car('#f7b044', motion)}
    <g transform="translate(500 0) scale(-1 1)">${car('#6cc1ea', motion)}</g>
    ${car('#a4d9c2', motion, passing)}
    ${showStar ? crashStar(motion) : ''}
  `;
}

// One SVG clock keeps both approaches and the impact in sync on each screen.
export function collisionComparison(motion) {
  return `<div class="speed-pair">
    <div class="speed-labels">
      <div>Group A <strong>“${collisionCues.A.wording}”</strong></div>
      <div>Group B <strong>“${collisionCues.B.wording}”</strong></div>
    </div>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1016 230" role="img"
      aria-label="The yellow and blue cars move at identical speeds in both versions. A slower green car passes in the other lane. Group A sees a ${collisionCues.A.limit} km/h sign. Group B sees a ${collisionCues.B.limit} km/h sign and a star at impact.">
      <g data-version="A">${collisionScene(false,motion)}</g>
      <g data-version="B" transform="translate(516 0)">${collisionScene(true,motion)}</g>
    </svg>
  </div>`;
}

// Pause the SVG clock in place so playback never rebuilds the answer form.
export function mountCollision(root) {
  const svg = root?.querySelector?.('svg');
  if (!svg?.pauseAnimations || !svg.unpauseAnimations) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'speed-playback';
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (paused) {
    svg.pauseAnimations();
    svg.setCurrentTime(freezeSeconds);
  }
  function label() {
    button.textContent = paused ? 'Play' : 'Pause';
    button.setAttribute('aria-label', button.textContent + ' animation');
  }
  button.addEventListener('click', () => {
    if (paused) svg.unpauseAnimations();
    else svg.pauseAnimations();
    paused = !paused;
    label();
  });
  label();
  root.append(button);
}
