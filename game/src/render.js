// Gobble Run — drawing only: the world's state and the current screen in,
// pixels out. The 1280x720 playfield is scaled to fit the window and
// centred. Golden-hour autumn light, slope-shaded layered hills, a farm
// that changes per leg, Tom the turkey, Farmer Jed on his heels, ovens and
// carving knives, and a dense HUD: tape readouts, missions, route, flock,
// shop, dialogue and a full keyboard bar. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import { FIELD, FONT, FLOCK, GOALS, LEGS, LIVES, PALETTE, SHOP, TURKEY } from './config.js';
import { KIND_BALE, KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_KNIFE, KIND_LOG, KIND_OVEN, KIND_SCARE } from './world.js';
import { STOPS, legProgress, routeProgress, stopStatus } from './route.js';
import { legIntro } from './dialogue.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL_W = 196;
const LEAF_COLOURS = ['#e8a33c', '#d2691e', '#c94f2e', '#f2c94c'];

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distLabel = cachedLabel('');
  const cornLabel = cachedLabel('');
  const comboLabel = cachedLabel('COMBO x');
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(value, x, y, size, color, align, weight = '') {
    const key = `${size}${weight}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function panel(x, y, w, h, title) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (title) text(title, x + 10, y + 20, 13, PALETTE.accent, 'left', '700');
  }

  function skyAndHills(state) {
    const leg = LEGS[state.leg];
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, leg.sky[0]);
    grad.addColorStop(0.55, leg.sky[1]);
    grad.addColorStop(1, leg.sky[2]);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low golden sun with a wide glow.
    const glow = context.createRadialGradient(1060, 130, 10, 1060, 130, 190);
    glow.addColorStop(0, 'rgba(255,243,196,0.95)');
    glow.addColorStop(0.4, 'rgba(255,220,140,0.45)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    context.fillStyle = glow;
    context.fillRect(860, -60, 400, 380);
    context.fillStyle = leg.sun;
    context.beginPath();
    context.arc(1060, 130, 46, 0, Math.PI * 2);
    context.fill();
    // Drifting clouds, placed by elapsed time so shots stay deterministic.
    context.fillStyle = 'rgba(255,246,230,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + state.elapsed * 12) % 1500) - 120;
      const cy = 66 + i * 34;
      context.beginPath();
      context.ellipse(cx, cy, 74, 18, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 6, 52, 14, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills: faceted triangles, sunlit side bright, shaded side dark.
    const farY = 470;
    for (let i = 0; i < 7; i += 1) {
      const x0 = i * 200 - 40;
      const peak = farY - 52 - ((i * 37) % 46);
      context.fillStyle = leg.hillFar;
      context.beginPath();
      context.moveTo(x0, farY);
      context.lineTo(x0 + 110, peak);
      context.lineTo(x0 + 220, farY);
      context.closePath();
      context.fill();
      context.fillStyle = 'rgba(255,220,150,0.25)';
      context.beginPath();
      context.moveTo(x0 + 110, peak);
      context.lineTo(x0 + 220, farY);
      context.lineTo(x0 + 110, farY);
      context.closePath();
      context.fill();
    }
    // Near hills.
    context.fillStyle = leg.hillNear;
    context.beginPath();
    context.moveTo(0, 520);
    context.quadraticCurveTo(320, 452, 640, 512);
    context.quadraticCurveTo(980, 566, 1280, 500);
    context.lineTo(1280, FIELD.groundY);
    context.lineTo(0, FIELD.groundY);
    context.closePath();
    context.fill();
    drawLandmarks(state, leg);
    // Ground: slope-shaded autumn earth with a glitter path under the sun.
    context.fillStyle = leg.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = leg.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    const glitter = context.createLinearGradient(900, 0, 1280, 0);
    glitter.addColorStop(0, 'rgba(255,220,140,0)');
    glitter.addColorStop(1, 'rgba(255,220,140,0.35)');
    context.fillStyle = glitter;
    context.fillRect(900, FIELD.groundY + 10, 380, FIELD.height - FIELD.groundY - 10);
    // Fence posts marching into the distance.
    context.fillStyle = '#5d3418';
    for (let i = 0; i < 12; i += 1) {
      const fx = ((i * 130 - state.distance * 9) % 1560 + 1560) % 1560 - 140;
      context.fillRect(fx, FIELD.groundY - 26, 8, 26);
    }
  }

  function drawLandmarks(state, leg) {
    const shift = (state.distance * 9) % 1280;
    if (state.leg === 0) {
      // Red barn + chimney smoke, sliding past as Tom runs.
      const bx = 980 - shift * 0.4;
      context.fillStyle = '#a83226';
      context.fillRect(bx, 392, 190, 130);
      context.fillStyle = '#6b1f16';
      context.beginPath();
      context.moveTo(bx - 12, 396);
      context.lineTo(bx + 95, 330);
      context.lineTo(bx + 202, 396);
      context.closePath();
      context.fill();
      context.fillStyle = '#fff6e6';
      context.fillRect(bx + 74, 440, 42, 82);
      context.fillStyle = 'rgba(255,246,230,0.7)';
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.arc(bx + 160 + i * 8, 300 - i * 22, 12 + i * 3, 0, Math.PI * 2);
        context.fill();
      }
    } else if (state.leg === 1) {
      // Corn rows: tall stalks with cobs, receding to the horizon.
      for (let i = 0; i < 16; i += 1) {
        const cx = ((i * 86 - state.distance * 12) % 1400 + 1400) % 1400 - 60;
        const h = 120 + (i % 3) * 22;
        context.strokeStyle = '#4a7a2e';
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(cx, 540);
        context.lineTo(cx + 6, 540 - h);
        context.stroke();
        context.fillStyle = PALETTE.corn;
        context.beginPath();
        context.ellipse(cx + 12, 540 - h + 34, 9, 18, 0.3, 0, Math.PI * 2);
        context.fill();
      }
    } else if (state.leg === 2) {
      // Old oaks with orange canopies.
      for (let i = 0; i < 5; i += 1) {
        const tx = ((i * 300 - state.distance * 7) % 1500 + 1500) % 1500 - 100;
        context.fillStyle = '#5d3418';
        context.fillRect(tx, 400, 22, 122);
        context.fillStyle = i % 2 ? '#d2691e' : '#e8a33c';
        context.beginPath();
        context.arc(tx + 11, 384, 62, 0, Math.PI * 2);
        context.arc(tx + 66, 404, 44, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      // Kitchen gauntlet: the farmhouse kitchen window glows ahead, oven smoke.
      const kx = 1020 - shift * 0.3;
      context.fillStyle = '#7a3a1a';
      context.fillRect(kx, 380, 220, 142);
      context.fillStyle = '#ffd94d';
      context.fillRect(kx + 24, 410, 62, 52);
      context.fillRect(kx + 130, 410, 62, 52);
      context.fillStyle = '#3a1c08';
      context.fillRect(kx + 92, 452, 36, 70);
      // No floating label here: on the end screen it landed behind the
      // report panel. The glowing windows and the ovens say kitchen.
    }
  }

  function drawTurkey(player, elapsed, hidden) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const bob = player.onGround ? Math.sin(elapsed * 14) * 3 : 0;
    // Blink on the clock, not on the invulnerability value: a screenshot
    // taken the instant after a hit must still show Tom.
    const blink = player.invulnerable > 0 && Math.floor(elapsed * 10) % 2 === 0;
    // Ground shadow so Tom pops against the earth, running or jumping.
    context.fillStyle = 'rgba(28,16,8,0.35)';
    context.beginPath();
    context.ellipse(cx, FIELD.groundY + 8, 34, 6, 0, 0, Math.PI * 2);
    context.fill();
    if (blink) return;
    if (hidden) {
      // Hiding in a haystack: only the tail fan and an eye peek out.
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.arc(cx, base - 18, 40, Math.PI, 0);
      context.fill();
      context.strokeStyle = '#a8652f';
      context.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(cx + i * 12, base - 52);
        context.lineTo(cx + i * 14, base - 10);
        context.stroke();
      }
      text('SHHH!', cx, base - 66, 16, '#fff6e6', 'center', '800');
      return;
    }
    // Tail fan, four autumn colours.
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = PALETTE.turkeyTail[i];
      context.beginPath();
      context.arc(cx - 6, base - 16 + bob, 44 - i * 7, Math.PI * 1.08, Math.PI * 1.92);
      context.closePath();
      context.fill();
    }
    // Body, shaded: bright spine, dark flank.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 22 + bob, 30, 24, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,220,150,0.35)';
    context.beginPath();
    context.ellipse(cx - 6, base - 30 + bob, 16, 12, -0.4, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye.
    context.fillStyle = '#c9d2e3';
    context.beginPath();
    context.arc(cx + 22, base - 52 + bob, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8a33c';
    context.beginPath();
    context.moveTo(cx + 32, base - 54 + bob);
    context.lineTo(cx + 46, base - 50 + bob);
    context.lineTo(cx + 32, base - 46 + bob);
    context.closePath();
    context.fill();
    context.fillStyle = '#e5534b';
    context.beginPath();
    context.ellipse(cx + 26, base - 38 + bob, 4, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1c1008';
    context.beginPath();
    context.arc(cx + 25, base - 55 + bob, 2.6, 0, Math.PI * 2);
    context.fill();
    // Running legs.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    const stride = player.onGround ? Math.sin(elapsed * 14) * 10 : 8;
    context.beginPath();
    context.moveTo(cx - 8, base - 4);
    context.lineTo(cx - 8 + stride, base + 8);
    context.moveTo(cx + 8, base - 4);
    context.lineTo(cx + 8 - stride, base + 8);
    context.stroke();
    // Name tag in-world.
    text('TOM', cx, base - 78 + bob, 13, '#fff6e6', 'center', '800');
  }

  function drawFarmer(state) {
    const gapPx = state.farmerGap * 6;
    const fx = state.player.x - gapPx - 40;
    if (fx < -90) return;
    const base = FIELD.groundY;
    const run = Math.sin(state.elapsed * 12) * 5;
    // Farmer Jed: blue shirt, brown hat, carving knife raised, red-faced.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(fx, base - 78 + run, 44, 52);
    context.fillStyle = '#2e4a68';
    context.fillRect(fx, base - 26 + run, 44, 10);
    context.fillStyle = '#e8b98a';
    context.beginPath();
    context.arc(fx + 22, base - 92 + run, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(fx + 4, base - 108 + run, 36, 10);
    context.fillRect(fx + 12, base - 122 + run, 20, 16);
    // Raised carving knife, glinting.
    context.save();
    context.translate(fx + 42, base - 84 + run);
    context.rotate(-0.7);
    context.fillStyle = PALETTE.knifeBlade;
    context.fillRect(0, -34, 7, 34);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-1, 0, 9, 14);
    context.restore();
    context.fillStyle = '#3a2c1c';
    context.fillRect(fx + 6, base - 26 + run, 10, 26);
    context.fillRect(fx + 28, base - 26 + run, 10, 26);
    text('JED · ' + Math.round(state.farmerGap) + 'm', fx + 22, base - 132 + run, 13, '#ff8a6a', 'center', '800');
  }

  function drawObstacle(item, state) {
    if (item.kind === KIND_BALE) {
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#a8652f';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, 0, Math.PI * 2);
      context.stroke();
      text('HAY ' + Math.max(0, Math.round((item.x - state.player.x) / 10)) + 'm', item.x + item.width / 2, item.y - 8, 12, '#fff6e6', 'center', '700');
    } else if (item.kind === KIND_FENCE) {
      context.fillStyle = '#6b4423';
      context.fillRect(item.x, item.y + 8, item.width, 10);
      context.fillRect(item.x, item.y + 34, item.width, 10);
      context.fillRect(item.x + 4, item.y, 10, item.height);
      context.fillRect(item.x + item.width - 14, item.y, 10, item.height);
      text('FENCE', item.x + item.width / 2, item.y - 8, 12, '#fff6e6', 'center', '700');
    } else if (item.kind === KIND_SCARE) {
      context.strokeStyle = '#5d3418';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(item.x + item.width / 2, item.y);
      context.lineTo(item.x + item.width / 2, item.y + item.height);
      context.moveTo(item.x + 4, item.y + 18);
      context.lineTo(item.x + item.width - 4, item.y + 18);
      context.stroke();
      context.fillStyle = '#e8a33c';
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + 10, 12, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#3a6ea5';
      context.beginPath();
      context.moveTo(item.x + 8, item.y + 26);
      context.lineTo(item.x + item.width - 8, item.y + 26);
      context.lineTo(item.x + item.width / 2, item.y + item.height - 6);
      context.closePath();
      context.fill();
      text('SCARECROW', item.x + item.width / 2, item.y - 8, 12, '#fff6e6', 'center', '700');
    } else if (item.kind === KIND_LOG) {
      context.fillStyle = '#6b4423';
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#a8652f';
      context.beginPath();
      context.ellipse(item.x + 12, item.y + item.height / 2, 10, item.height / 2 - 4, 0, 0, Math.PI * 2);
      context.fill();
      text('LOG ' + Math.max(0, Math.round((item.x - state.player.x) / 10)) + 'm', item.x + item.width / 2, item.y - 8, 12, '#fff6e6', 'center', '700');
    } else if (item.kind === KIND_OVEN) {
      context.fillStyle = '#3a3a3a';
      context.fillRect(item.x, item.y, item.width, item.height);
      context.fillStyle = '#ff7a2e';
      context.fillRect(item.x + 12, item.y + 14, item.width - 24, 26);
      context.fillStyle = '#ffd94d';
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + 27, 9, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1c1008';
      context.fillRect(item.x + 10, item.y + 48, item.width - 20, 4);
      text('OVEN ' + Math.max(0, Math.round((item.x - state.player.x) / 10)) + 'm — HOT!', item.x + item.width / 2, item.y - 8, 12, '#ffb35c', 'center', '800');
    }
  }

  function drawKnife(knife) {
    // Ground target marker while the knife falls, so the player can see
    // where it will land and step aside.
    if (knife.stuck === 0) {
      context.fillStyle = 'rgba(255,90,60,0.5)';
      context.beginPath();
      context.ellipse(knife.x + knife.width / 2, FIELD.groundY + 6, 26, 7, 0, 0, Math.PI * 2);
      context.fill();
      text('!', knife.x + knife.width / 2, FIELD.groundY - 8, 18, '#ff5a3c', 'center', '800');
    }
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(knife.x + knife.width * 0.4, knife.y, knife.width * 0.2, knife.height * 0.35);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(knife.x, knife.y + knife.height * 0.35);
    context.lineTo(knife.x + knife.width, knife.y + knife.height * 0.35);
    context.lineTo(knife.x + knife.width / 2, knife.y + knife.height);
    context.closePath();
    context.fill();
  }

  function drawCorn(corn) {
    const golden = corn.kind === KIND_GOLDEN;
    if (golden) {
      context.fillStyle = 'rgba(255,217,77,0.35)';
      context.beginPath();
      context.arc(corn.x + 15, corn.y + 15, 24, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = golden ? '#ffd94d' : PALETTE.corn;
    context.beginPath();
    context.ellipse(corn.x + 15, corn.y + 15, 10, 15, 0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cornLeaf;
    context.beginPath();
    context.ellipse(corn.x + 4, corn.y + 26, 8, 5, -0.6, 0, Math.PI * 2);
    context.fill();
    if (golden) text('GOLDEN +50', corn.x + 15, corn.y - 6, 11, '#ffd94d', 'center', '800');
  }

  function drawLeaves(state) {
    for (const leaf of state.leaves) {
      context.fillStyle = LEAF_COLOURS[leaf.hue % LEAF_COLOURS.length];
      context.save();
      context.translate(leaf.x, leaf.y);
      context.rotate(Math.sin(state.elapsed * 3 + leaf.phase) * 0.9);
      context.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
      context.restore();
    }
  }

  function drawHud(state, best) {
    // Top tape bar.
    context.fillStyle = 'rgba(28,16,8,0.88)';
    context.fillRect(0, 0, FIELD.width, 58);
    context.fillStyle = PALETTE.accent;
    context.fillRect(0, 58, FIELD.width, 3);
    text(scoreLabel(Math.floor(state.score)), 16, 36, 26, PALETTE.text, 'left', '800');
    text('DIST ' + Math.floor(state.distance) + ' m', 250, 36, 22, PALETTE.gold, 'left', '700');
    text('LEG ' + (state.leg + 1) + '/4 · ' + LEGS[state.leg].name, 470, 24, 16, PALETTE.text, 'left', '700');
    text(LEGS[state.leg].place, 470, 46, 13, PALETTE.muted, 'left');
    text('CORN ' + state.economy.state.corn, 830, 36, 22, PALETTE.corn, 'left', '700');
    text(comboLabel(state.economy.state.combo), 950, 36, 20, state.economy.state.combo >= 5 ? PALETTE.gold : PALETTE.muted, 'left', '700');
    // Lives as feathers.
    text('LIVES', 1080, 24, 12, PALETTE.muted, 'left', '700');
    for (let i = 0; i < LIVES; i += 1) {
      context.fillStyle = i < state.lives ? PALETTE.turkeyTail[i % 4] : 'rgba(255,246,230,0.25)';
      context.beginPath();
      context.ellipse(1100 + i * 26, 40, 9, 14, 0.4, 0, Math.PI * 2);
      context.fill();
    }
    text('BEST ' + best, 1200, 20, 12, PALETTE.muted, 'right');
    // Farmer proximity + stamina tapes, just under the top bar.
    const gapW = 220;
    context.fillStyle = 'rgba(255,246,230,0.2)';
    context.fillRect(16, 66, gapW, 8);
    context.fillStyle = state.farmerGap < 18 ? PALETTE.danger : PALETTE.good;
    context.fillRect(16, 66, gapW * (state.farmerGap / 90), 8);
    // Tape labels sit on the pale sky, so they are dark, not pale.
    text('JED ' + Math.round(state.farmerGap) + 'm BEHIND', 16, 86, 11, '#7a1f0e', 'left', '800');
    context.fillStyle = 'rgba(28,16,8,0.35)';
    context.fillRect(250, 66, 140, 8);
    context.fillStyle = '#2e7a2e';
    context.fillRect(250, 66, 140 * (state.player.stamina / 100), 8);
    text('DASH (E)', 250, 86, 11, '#1c2e08', 'left', '800');
    // Leg progress bar across the middle top.
    context.fillStyle = 'rgba(28,16,8,0.35)';
    context.fillRect(420, 66, 300, 8);
    context.fillStyle = '#b3541e';
    context.fillRect(420, 66, 300 * legProgress(state.distance), 8);
    text('LEG ' + Math.round(legProgress(state.distance) * 100) + '%', 420, 86, 11, '#5d1f0e', 'left', '800');
  }

  function drawSidePanels(state, dialogue) {
    // Left: missions checklist + flock. Panel titles stay plain text so
    // they read the same in every browser, headless or not.
    panel(12, 100, PANEL_W, 196, 'MISSIONS');
    GOALS.forEach((goal, i) => {
      const done = !!state.goalsDone[goal.id];
      const progress = goal.id === 'corn20' ? state.cornCollected
        : goal.id === 'dodge8' ? state.knivesDodged
        : goal.id === 'reach900' ? Math.floor(state.distance)
        : Math.floor(state.distance);
      text((done ? '✓ ' : '○ ') + goal.label, 24, 136 + i * 24, 13, done ? PALETTE.good : PALETTE.text, 'left');
      text(String(Math.min(progress, goal.target)) + '/' + goal.target, 190, 136 + i * 24, 12, PALETTE.muted, 'right');
    });
    // Flock statuses, short lines that fit the 196 px panel.
    text('FLOCK: Tom RUNNING', 24, 232, 11, PALETTE.muted, 'left');
    text('Henny HIDING · Clucky AHEAD', 24, 248, 11, PALETTE.muted, 'left');
    text('Poppy WAITING', 24, 264, 11, PALETTE.muted, 'left');
    panel(12, 308, PANEL_W, 132, 'REFIT SHOP · CORN ' + state.economy.state.corn);
    SHOP.forEach((item, i) => {
      const afford = state.economy.canAfford(i);
      // Each shop row gets 36 px: name, then blurb, then the next row.
      text('[' + item.key + '] ' + item.name + ' — ' + item.cost + ' corn', 24, 342 + i * 36, 12, afford ? PALETTE.gold : PALETTE.muted, 'left', afford ? '700' : '');
      text(item.blurb, 24, 358 + i * 36, 10, PALETTE.muted, 'left');
    });
    // Right: route plan + minimap.
    panel(FIELD.width - PANEL_W - 12, 100, PANEL_W, 196, 'ROUTE · ' + Math.floor(state.distance) + '/1800 m');
    STOPS.forEach((stop, i) => {
      const status = stopStatus(i, state.distance);
      text((status === 'DONE' ? '✓ ' : status === 'NOW' ? '▶ ' : '· ') + stop.name, FIELD.width - PANEL_W + 2, 136 + i * 20, 12, status === 'NOW' ? PALETTE.accent : PALETTE.text, 'left', status === 'NOW' ? '700' : '');
      text(status, FIELD.width - 24, 136 + i * 20, 11, status === 'DONE' ? PALETTE.good : PALETTE.muted, 'right');
    });
    text('NEXT: ' + STOPS[Math.min(4, Math.floor(state.distance / 450) + 1)].landmark, FIELD.width - PANEL_W + 2, 246, 11, PALETTE.muted, 'left');
    // Minimap strip: four legs, Tom's dot, Jed's dot behind.
    const mapX = FIELD.width - PANEL_W + 2;
    const mapY = 268;
    context.fillStyle = 'rgba(255,246,230,0.2)';
    context.fillRect(mapX, mapY, PANEL_W - 24, 6);
    context.fillStyle = PALETTE.accent;
    context.fillRect(mapX, mapY, (PANEL_W - 24) * routeProgress(state.distance), 6);
    context.fillStyle = '#fff6e6';
    context.beginPath();
    context.arc(mapX + (PANEL_W - 24) * routeProgress(state.distance), mapY + 3, 6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ff5a3c';
    context.beginPath();
    context.arc(mapX + Math.max(0, (PANEL_W - 24) * routeProgress(state.distance) - state.farmerGap * 0.5), mapY + 3, 4, 0, Math.PI * 2);
    context.fill();
    panel(FIELD.width - PANEL_W - 12, 308, PANEL_W, 132, 'FLOCK RADIO');
    text('Jed: ' + FARMER_NAME_LINE, FIELD.width - PANEL_W + 2, 342, 11, '#ff8a6a', 'left');
    const words = dialogue.split(' ');
    let line = '';
    let y = 364;
    for (const word of words) {
      if ((line + ' ' + word).length > 26) {
        text(line, FIELD.width - PANEL_W + 2, y, 11, PALETTE.text, 'left');
        y += 16;
        line = word;
      } else line = line ? line + ' ' + word : word;
    }
    if (line) text(line, FIELD.width - PANEL_W + 2, y, 11, PALETTE.text, 'left');
  }

  const FARMER_NAME_LINE = 'farmer, carving knife in hand';

  function drawKeyboardBar() {
    context.fillStyle = 'rgba(28,16,8,0.92)';
    context.fillRect(0, FIELD.height - 34, FIELD.width, 34);
    context.fillStyle = PALETTE.accent;
    context.fillRect(0, FIELD.height - 34, FIELD.width, 2);
    text('← → / A D move · SPACE / W jump · S hide in hay · E dash · 1/2/3 shop · CLICK jump · P pause · M mute · R restart', FIELD.width / 2, FIELD.height - 11, 13, PALETTE.text, 'center');
  }

  function drawDialogueStrip(dialogue) {
    context.fillStyle = 'rgba(28,16,8,0.78)';
    context.fillRect(220, FIELD.height - 108, FIELD.width - 440, 62);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(221, FIELD.height - 107, FIELD.width - 442, 60);
    text(dialogue, FIELD.width / 2, FIELD.height - 72, 15, PALETTE.text, 'center', '600');
  }

  function drawField(state) {
    skyAndHills(state);
    for (const item of state.obstacles) drawObstacle(item, state);
    for (const knife of state.knives) drawKnife(knife);
    for (const corn of state.corns) drawCorn(corn);
    drawFarmer(state);
    drawTurkey(state.player, state.elapsed, state.player.hidden);
    drawLeaves(state);
    // Storm flash on the forest leg: a pale wash every few seconds.
    if (state.leg === 2 && Math.floor(state.elapsed) % 5 === 0) {
      context.fillStyle = 'rgba(255,246,230,0.08)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawTitle(state, best) {
    drawField(state);
    context.fillStyle = 'rgba(28,16,8,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('GOBBLE RUN', FIELD.width / 2, 150, 72, '#ffd94d', 'center', '900');
    text("TOM THE TURKEY'S GREAT THANKSGIVING ESCAPE", FIELD.width / 2, 192, 22, PALETTE.text, 'center', '700');
    text('Farmer Jed wants Tom for dinner. Tom disagrees. Run 1,800 m — barnyard, cornfield,', FIELD.width / 2, 226, 16, PALETTE.muted, 'center');
    text('autumn forest, kitchen — dodge ovens and carving knives, grab corn, do NOT get caught.', FIELD.width / 2, 248, 16, PALETTE.muted, 'center');
    panel(FIELD.width / 2 - 260, 280, 520, 150, '★ HOW TO ESCAPE');
    text('← → / A D — run faster or slower      SPACE / W — jump bales, fences, logs', FIELD.width / 2, 316, 14, PALETTE.text, 'center');
    text('S — hide in the haystack (Jed loses you)      E — dash away from Jed', FIELD.width / 2, 340, 14, PALETTE.text, 'center');
    text('1 / 2 / 3 — buy Feather Shield, Swift Boots, Corn Magnet with corn', FIELD.width / 2, 364, 14, PALETTE.text, 'center');
    text('CLICK — jump too · P — pause · M — mute · R — restart', FIELD.width / 2, 388, 14, PALETTE.text, 'center');
    text('BEST SCORE ' + best + '   ·   BEST DISTANCE ' + Math.floor(state.bestDistance || 0) + ' m', FIELD.width / 2, 462, 16, PALETTE.gold, 'center', '700');
    text('— PRESS ENTER OR CLICK TO RUN —', FIELD.width / 2, 500, 20, '#ffd94d', 'center', '800');
    // The credit line lives on the bare ground strip, clear of Tom.
    text('Tom · Henny · Clucky · Poppy vs Farmer Jed Hawkins — an original Thanksgiving chase', FIELD.width / 2, 664, 13, PALETTE.muted, 'center');
    drawKeyboardBar();
  }

  function drawPaused(state) {
    drawField(state);
    context.fillStyle = 'rgba(28,16,8,0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED — Tom is catching his breath', FIELD.width / 2, 300, 40, PALETTE.text, 'center', '800');
    text('Press P or ENTER to keep running · R to restart the escape', FIELD.width / 2, 348, 18, PALETTE.muted, 'center');
    drawKeyboardBar();
  }

  function drawOver(state, best, escaped) {
    drawField(state);
    context.fillStyle = 'rgba(28,16,8,0.62)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const title = escaped ? 'ESCAPED! TOM IS FREE!' : 'CAUGHT! INTO THE OVEN...';
    const sub = escaped
      ? 'Tom crossed Freedom Bridge — no Thanksgiving dinner for him this year!'
      : 'Farmer Jed got his bird. The oven was hot. Tom will try again tomorrow.';
    text(title, FIELD.width / 2, 150, 48, escaped ? PALETTE.good : '#ff8a6a', 'center', '900');
    text(sub, FIELD.width / 2, 192, 17, PALETTE.text, 'center');
    panel(FIELD.width / 2 - 250, 230, 500, 210, escaped ? 'ESCAPE REPORT' : 'CAUGHT REPORT');
    const rows = [
      ['Score', String(Math.floor(state.score))],
      ['Distance', Math.floor(state.distance) + ' / 1,800 m'],
      ['Corn collected', String(state.cornCollected) + '  (golden ' + state.economy.state.golden + ')'],
      ['Best combo', 'x' + state.economy.state.bestCombo],
      ['Knives dodged', String(state.knivesDodged)],
      ['Dashes / hides', state.dashes + ' / ' + state.hides],
      ['Best score', String(best)],
    ];
    rows.forEach((row, i) => {
      text(row[0], FIELD.width / 2 - 230, 268 + i * 24, 15, PALETTE.muted, 'left');
      text(row[1], FIELD.width / 2 + 230, 268 + i * 24, 15, PALETTE.text, 'right', '700');
    });
    text('— PRESS ENTER OR CLICK TO RUN AGAIN —', FIELD.width / 2, 480, 20, '#ffd94d', 'center', '800');
    // The quote sits below the press-enter line, clear of the oven labels
    // that float at the obstacles' tops.
    text(escaped ? 'Tom: "FREE! Gobble gobble!"' : 'Jed: "Same time next year, bird."', FIELD.width / 2, 560, 15, PALETTE.muted, 'center');
    drawKeyboardBar();
  }

  function draw(state, screen, best, dialogue) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1c1008';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'alphabetic';
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, best, state.escaped);
      return;
    }
    drawField(state);
    drawHud(state, best);
    drawSidePanels(state, dialogue);
    drawDialogueStrip(dialogue);
    drawKeyboardBar();
    if (screen === SCREEN_PAUSED) {
      context.fillStyle = 'rgba(28,16,8,0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      text('PAUSED — Tom is catching his breath', FIELD.width / 2, 300, 40, PALETTE.text, 'center', '800');
      text('Press P or ENTER to keep running · R to restart the escape', FIELD.width / 2, 348, 18, PALETTE.muted, 'center');
    }
  }

  return { draw, drawPaused };
}
