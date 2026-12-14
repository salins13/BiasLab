// Both cars use the same path, mirrored around the centre of the road.
const approachSeconds = 1.2;
const cycleSeconds = 3.2;
const burstSeconds = 0.55;
const startX = 12;
const contactX = 178;
const roadY = 121;

// All tracks repeat on one clock. Hold at impact until the next approach.
function loopTiming(...seconds) {
  const times = [0, ...seconds.map(s => Number((s / cycleSeconds).toFixed(8))), 1].join(';');
  return `dur="${cycleSeconds}s" keyTimes="${times}" calcMode="linear" repeatCount="indefinite"`;
}

function car(colour, motion) {
  const travel = motion ?
    `<animateTransform attributeName="transform" type="translate"
      values="${startX} ${roadY};${contactX} ${roadY};${contactX} ${roadY}"
      ${loopTiming(approachSeconds)}/>` : '';
  return `<g transform="translate(${motion ? startX : contactX} ${roadY})">
    ${travel}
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
      <circle r="8.5" fill="#122633"/>
      <circle r="4.8" fill="#d6e2e7"/>
      <circle r="2" fill="#607688"/>
    </g>`).join('')}
  </g>`;
}

function crashStar(motion) {
  const burst = motion ? `
    <animate attributeName="opacity" begin="${approachSeconds}s"
      values="1;1;0;0" ${loopTiming(burstSeconds * 0.68, burstSeconds)}/>
    <animateTransform attributeName="transform" type="scale" begin="${approachSeconds}s"
      values=".48;1.12;1;1" ${loopTiming(burstSeconds * 0.18, burstSeconds * 0.35)}/>` : '';
  return `<g transform="translate(250 142)">
    <g opacity="${motion ? 0 : 1}">
      ${burst}
      <path d="M-3-39L5-17L23-31L16-10L38-9L20 3L35 20L12 15L10 38L-3 18L-20 32L-16 11L-39 7L-18-4L-32-23L-10-16Z"
        fill="#ffb12f" stroke="#582a1b" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-2-23L4-9L13-17L9-5L23-5L10 2L18 11L6 8L5 21L-2 10L-12 18L-9 6L-22 4L-9-2L-17-13L-5-9Z"
        fill="#fff8ca"/>
    </g>
  </g>`;
}

export function collisionScene(showStar, motion) {
  return `<rect width="500" height="230" fill="#dcecf2"/>
    <path d="M0 91Q64 47 131 77T261 69T391 70T500 63V112H0Z" fill="#b2cfc7"/>
    <path d="M0 85Q76 70 140 91T305 85T500 81V230H0Z" fill="#94b9a3"/>
    <rect y="99" width="500" height="107" fill="#536675"/>
    <path d="M0 105H500M0 200H500" stroke="#fff" stroke-width="3"/>
    <path d="M0 175H500" stroke="#e7edf0" stroke-width="3" stroke-dasharray="22 14"/>
    ${car('#f7b044', motion)}
    <g transform="translate(500 0) scale(-1 1)">${car('#6cc1ea', motion)}</g>
    ${showStar ? crashStar(motion) : ''}
  `;
}

// One SVG clock keeps both approaches and the impact in sync on each screen.
export function collisionComparison(motion) {
  return `<div class="speed-pair">
    <div class="speed-labels">
      <div>Group A <strong>“hit”</strong></div>
      <div>Group B <strong>“smashed into”</strong></div>
    </div>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1016 230" role="img"
      aria-label="The cars move at the same speed and meet at the same time. Only Group B, on the right, sees a star at impact.">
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
    svg.setCurrentTime(approachSeconds + 0.1);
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
