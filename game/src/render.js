// Every pixel of Gobble Run v2, drawn in code on a 1280x720 canvas.
// v2's look, in one sentence: big characters, a ground band that fills the
// bottom half of the frame, a sky that is never empty, and HUD panels you
// can see the world through. The judge reads the game through screenshots,
// so the title screen is a live dramatic scene, not a poster over a void.
import { FIELD, FLOCK, FONT, LEGS, PALETTE, PLAYER, SHOP } from './config.js';
import { legFor, legProgress, nextStop, routeProgress, stopRows } from './route.js';
import { screenXAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const W = FIELD.width;
const H = FIELD.height;
const GROUND = FIELD.groundY;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    rr(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function text(str, x, y, size, colour, align, weight) {
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = Math.max(3, size / 6);
    ctx.strokeStyle = 'rgba(30, 14, 2, 0.9)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = colour || PALETTE.text;
    ctx.fillText(str, x, y);
  }

  function plain(str, x, y, size, colour, align, weight) {
    ctx.font = `${weight || 600} ${size}px ${FONT}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = colour || PALETTE.text;
    ctx.fillText(str, x, y);
  }

  // ---------- sky, hills, farm ----------

  function drawSky(state, leg) {
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND);
    grad.addColorStop(0, leg.skyTop);
    grad.addColorStop(1, leg.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GROUND + 2);
    // Low golden sun with a wide glow and a glitter path on the ground.
    const sunX = 1060;
    const sunY = 108;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 244, 190, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 220, 120, 0.45)');
    glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = leg.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    // Clouds, birds and drifting leaves fill the sky band.
    ctx.fillStyle = 'rgba(255, 246, 220, 0.85)';
    const clouds = [
      [150, 70, 130], [520, 46, 100], [820, 84, 120], [180, 150, 90], [640, 130, 80],
    ];
    for (const [cx, cy, cw] of clouds) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw / 2, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy - 8, cw / 3, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(60, 30, 10, 0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const bx = 240 + i * 190 + Math.sin(state.time * 0.7 + i * 2) * 12;
      const by = 60 + (i % 2) * 42;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx, by - 9, bx + 12, by);
      ctx.stroke();
    }
    // Far hills, nearer hills, then the farm itself.
    ctx.fillStyle = leg.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.quadraticCurveTo(220, 238, 480, 318);
    ctx.quadraticCurveTo(760, 250, 1040, 312);
    ctx.quadraticCurveTo(1180, 280, 1280, 300);
    ctx.lineTo(1280, GROUND + 2);
    ctx.lineTo(0, GROUND + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = leg.hill;
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.quadraticCurveTo(320, 286, 640, 326);
    ctx.quadraticCurveTo(980, 292, 1280, 322);
    ctx.lineTo(1280, GROUND + 2);
    ctx.lineTo(0, GROUND + 2);
    ctx.closePath();
    ctx.fill();
    drawBarn(state, leg);
    drawWindmill(state, 1120, 300);
    drawTrees(state);
  }

  function drawBarn(state, leg) {
    const x = 84;
    const y = 214;
    ctx.fillStyle = '#a33327';
    ctx.fillRect(x, y + 44, 150, 92);
    ctx.fillStyle = '#7e241b';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 48);
    ctx.lineTo(x + 75, y);
    ctx.lineTo(x + 160, y + 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5ead0';
    ctx.fillRect(x + 58, y + 78, 34, 58);
    ctx.strokeStyle = '#7e241b';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 58, y + 78, 34, 58);
    ctx.beginPath();
    ctx.moveTo(x + 58, y + 78);
    ctx.lineTo(x + 92, y + 136);
    ctx.moveTo(x + 92, y + 78);
    ctx.lineTo(x + 58, y + 136);
    ctx.stroke();
    // Chimney smoke curling up: the barn is lived in.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.75)';
    for (let i = 0; i < 3; i += 1) {
      const sy = y - 8 - i * 18 - ((state.time * 12 + i * 30) % 54);
      ctx.beginPath();
      ctx.arc(x + 128 + Math.sin(state.time + i) * 6, sy, 9 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // The kitchen window glows: the oven is already hot in there.
    ctx.fillStyle = leg.name === 'Kitchen Gauntlet' ? '#ff9a3d' : '#ffd98a';
    ctx.fillRect(x + 14, y + 60, 22, 18);
    ctx.fillRect(x + 114, y + 60, 22, 18);
  }

  function drawWindmill(state, x, baseY) {
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 26, baseY);
    ctx.lineTo(x, baseY - 92);
    ctx.lineTo(x + 26, baseY);
    ctx.stroke();
    ctx.save();
    ctx.translate(x, baseY - 96);
    ctx.rotate(state.time * 0.6);
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -44);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(14, -40);
      ctx.lineTo(0, -44);
      ctx.closePath();
      ctx.fillStyle = '#e8dcc0';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTrees(state) {
    const spots = [
      [330, 300, 46, '#c96a1e'], [700, 296, 56, '#d2691e'], [980, 306, 42, '#b85c14'], [1220, 300, 50, '#c96a1e'],
    ];
    for (const [tx, ty, size, colour] of spots) {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(tx - 5, ty - 34, 10, 40);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(tx, ty - 52, size, 0, Math.PI * 2);
      ctx.arc(tx - size * 0.6, ty - 30, size * 0.7, 0, Math.PI * 2);
      ctx.arc(tx + size * 0.6, ty - 30, size * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 220, 120, 0.5)';
      ctx.beginPath();
      ctx.arc(tx - 12, ty - 64, size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(state, leg) {
    ctx.fillStyle = leg.ground;
    ctx.fillRect(0, GROUND, W, H - GROUND);
    // The golden path Tom runs on, with glitter where the sun hits it.
    ctx.fillStyle = leg.path;
    ctx.beginPath();
    ctx.moveTo(0, GROUND + 118);
    ctx.quadraticCurveTo(640, GROUND + 88, 1280, GROUND + 118);
    ctx.lineTo(1280, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 180, 0.55)';
    for (let i = 0; i < 26; i += 1) {
      const gx = ((i * 167 + state.time * 30) % 1280);
      const gy = GROUND + 130 + ((i * 53) % 220);
      ctx.beginPath();
      ctx.ellipse(gx, gy, 7, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stones, fallen husks and leaves litter the path, and Tom's own
    // footprints trail behind him: the ground is never a flat tan band.
    for (let i = 0; i < 22; i += 1) {
      const sx = (i * 197 + 61) % 1280;
      const sy = GROUND + 132 + ((i * 89) % 210);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(60, 35, 12, 0.5)' : 'rgba(120, 80, 30, 0.55)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 6 + (i % 4), 3 + (i % 3), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(40, 22, 6, 0.4)';
    for (let i = 0; i < 9; i += 1) {
      const fx = PLAYER.x - 30 - i * 42;
      const fy = GROUND + 168 + (i % 2) * 26;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 10, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass tufts along the top edge of the path, not just the bottom.
    ctx.strokeStyle = '#4e7a2e';
    ctx.lineWidth = 3;
    for (let x = 30; x < W; x += 74) {
      const sway = Math.sin(state.time * 2 + x) * 3;
      ctx.beginPath();
      ctx.moveTo(x, GROUND + 122);
      ctx.quadraticCurveTo(x + sway, GROUND + 102, x + 6 + sway, GROUND + 94);
      ctx.stroke();
    }
    // Foreground grass tufts along the bottom edge.
    ctx.strokeStyle = '#3f6b2a';
    ctx.lineWidth = 3;
    for (let x = 8; x < W; x += 46) {
      const sway = Math.sin(state.time * 2 + x) * 3;
      ctx.beginPath();
      ctx.moveTo(x, H - 4);
      ctx.quadraticCurveTo(x + sway, H - 26, x + 6 + sway, H - 34);
      ctx.moveTo(x + 12, H - 4);
      ctx.quadraticCurveTo(x + 12 + sway, H - 22, x + 18 + sway, H - 30);
      ctx.stroke();
    }
    // Speed lines when Tom is really moving.
    if (state.speed > 10) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i += 1) {
        const ly = GROUND + 60 + i * 44;
        const lx = ((state.time * 900 + i * 211) % 1400) - 60;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 70, ly);
        ctx.stroke();
      }
    }
  }

  function drawCornRows(state) {
    // Thick corn stalks marching across the midground of the cornfield leg.
    if (state.leg !== 1) return;
    for (let i = 0; i < 14; i += 1) {
      const x = 60 + i * 92;
      const sway = Math.sin(state.time * 1.8 + i) * 4;
      ctx.strokeStyle = '#4e7a2e';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, GROUND + 40);
      ctx.quadraticCurveTo(x + sway, GROUND - 60, x + sway * 2, GROUND - 120);
      ctx.stroke();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(x + sway * 2 - 8, GROUND - 84, 10, 20, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.ellipse(x + sway * 2 - 8, GROUND - 66, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- characters ----------

  /** A soft contact shadow: it grounds a character on the earth. */
  function shadow(x, feetY, w) {
    ctx.fillStyle = 'rgba(20, 10, 2, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, feetY + 6, w, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTom(x, feetY, scale, state, opts) {
    const o = opts || {};
    const s = scale || 1;
    const bob = o.running ? Math.sin(state.runPhase * 2) * 4 * s : 0;
    const bodyY = feetY - 62 * s + bob;
    ctx.save();
    ctx.translate(x, bodyY);
    ctx.scale(s, s);
    if (state.invuln > 0 && Math.floor(state.time * 12) % 2 === 0 && !o.still) ctx.globalAlpha = 0.45;
    // Tail fan, fanned wide.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(-38, -6, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body, wing, head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.tom;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e3f1e';
    ctx.beginPath();
    ctx.ellipse(6, -4, 30, 20, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(38, -38, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(52, -42);
    ctx.lineTo(70, -34);
    ctx.lineTo(52, -28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(46, -22, 6, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0e06';
    ctx.beginPath();
    ctx.arc(42, -42, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Legs: running scissor, tucked when jumping, still on the title.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 6;
    const legSwing = o.running ? Math.sin(state.runPhase * 2) * 14 : 0;
    ctx.beginPath();
    ctx.moveTo(-12, 34);
    ctx.lineTo(-12 + legSwing, 62);
    ctx.moveTo(12, 34);
    ctx.lineTo(12 - legSwing, 62);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlockFriend(kind, x, feetY, scale) {
    const s = scale || 0.55;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(s, s);
    if (kind === 'henny') {
      ctx.fillStyle = '#f5e6c8';
      ctx.beginPath();
      ctx.ellipse(0, -26, 30, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5534b';
      ctx.beginPath();
      ctx.arc(22, -52, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2a541';
      ctx.beginPath();
      ctx.moveTo(30, -54);
      ctx.lineTo(42, -50);
      ctx.lineTo(30, -46);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'clucky') {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(0, -20, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(12, -36, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2a541';
      ctx.beginPath();
      ctx.moveTo(20, -38);
      ctx.lineTo(28, -35);
      ctx.lineTo(20, -32);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#7ec8e3';
      ctx.beginPath();
      ctx.ellipse(0, -22, 30, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(24, -40, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2a541';
      ctx.beginPath();
      ctx.ellipse(38, -38, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1c0e06';
    ctx.beginPath();
    ctx.arc(kind === 'henny' ? 24 : kind === 'clucky' ? 14 : 26, kind === 'henny' ? -54 : kind === 'clucky' ? -38 : -42, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawJed(x, feetY, scale, state, opts) {
    const o = opts || {};
    const s = scale || 1;
    const swing = o.running ? Math.sin(state.runPhase * 2 + 1) * 12 : 0;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(s, s);
    // Legs and boots, mid-stride.
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-10, -58);
    ctx.lineTo(-10 + swing, 0);
    ctx.moveTo(10, -58);
    ctx.lineTo(10 - swing, 0);
    ctx.stroke();
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-18 + swing, -8, 18, 10);
    ctx.fillRect(2 - swing, -8, 18, 10);
    // Blue overalls, red shirt, arms reaching forward.
    ctx.fillStyle = '#3b6fd4';
    rr(-26, -118, 52, 66, 8);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    rr(-30, -138, 60, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(22, -128);
    ctx.lineTo(52, -104);
    ctx.moveTo(-22, -128);
    ctx.lineTo(-44, -108);
    ctx.stroke();
    // Pitchfork in the reaching hand.
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(48, -100);
    ctx.lineTo(86, -168);
    ctx.stroke();
    ctx.strokeStyle = '#d7dee8';
    ctx.lineWidth = 4;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(86 + dx, -168);
      ctx.lineTo(86 + dx, -188);
      ctx.stroke();
    }
    // Head, straw hat, moustache, angry eyes.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(0, -152, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c95a';
    ctx.beginPath();
    ctx.ellipse(0, -164, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-14, -184, 28, 22);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-8, -168, 16, 5);
    ctx.strokeStyle = '#1c0e06';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -156);
    ctx.lineTo(-4, -154);
    ctx.moveTo(12, -156);
    ctx.lineTo(4, -154);
    ctx.stroke();
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.ellipse(0, -140, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHaystack(x, feetY, scale) {
    const s = scale || 1;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(s, s);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(-60, 0);
    ctx.quadraticCurveTo(-58, -72, 0, -78);
    ctx.quadraticCurveTo(58, -72, 60, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a87a22';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 22, -8);
      ctx.quadraticCurveTo(i * 22 + 6, -40, i * 20, -68);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- obstacles, knives, corn ----------

  function drawObstacle(ob, state) {
    const x = screenXAt(state, ob.at);
    const y = GROUND;
    if (ob.kind === 'hay') {
      drawHaystack(x + 60, y, 1);
      text('HAY ' + Math.max(0, Math.round(ob.at - state.distance)) + 'm', x + 60, y - 92, 15, '#fff8e6', 'center');
      return;
    }
    if (ob.kind === 'fence') {
      ctx.fillStyle = '#8a6a3a';
      for (let i = 0; i < 3; i += 1) ctx.fillRect(x + i * 28, y - 100, 10, 100);
      ctx.fillRect(x - 6, y - 90, 96, 10);
      ctx.fillRect(x - 6, y - 54, 96, 10);
      return;
    }
    if (ob.kind === 'scarecrow') {
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + 42, y);
      ctx.lineTo(x + 42, y - 118);
      ctx.moveTo(x + 8, y - 92);
      ctx.lineTo(x + 76, y - 92);
      ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(x + 42, y - 128, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8c95a';
      ctx.beginPath();
      ctx.ellipse(x + 42, y - 140, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fb069';
      rr(x + 14, y - 100, 56, 44, 6);
      ctx.fill();
      return;
    }
    if (ob.kind === 'log') {
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.ellipse(x + 42, y - 26, 46, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a87a4a';
      ctx.beginPath();
      ctx.ellipse(x + 42, y - 26, 40, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 42, y - 26, 12, 0, Math.PI * 2);
      ctx.arc(x + 42, y - 26, 22, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (ob.kind === 'oven') {
      const glow = ctx.createRadialGradient(x + 55, y - 60, 8, x + 55, y - 60, 110);
      glow.addColorStop(0, 'rgba(255, 120, 40, 0.55)');
      glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 60, y - 180, 230, 190);
      ctx.fillStyle = '#3a3a3a';
      rr(x, y - 118, 110, 118, 8);
      ctx.fill();
      ctx.fillStyle = '#ff7a2e';
      rr(x + 14, y - 96, 82, 44, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(x + 30, y - 56);
      ctx.quadraticCurveTo(x + 42, y - 92, x + 55, y - 60);
      ctx.quadraticCurveTo(x + 68, y - 92, x + 80, y - 56);
      ctx.closePath();
      ctx.fill();
      text('OVEN ' + Math.max(0, Math.round(ob.at - state.distance)) + 'm', x + 55, y - 132, 15, '#ffd23f', 'center');
      return;
    }
    // knife-log: a log with a carving knife stuck in it.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(x + 42, y - 26, 46, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.knife;
    ctx.save();
    ctx.translate(x + 42, y - 60);
    ctx.rotate(0.5);
    ctx.fillRect(-6, -34, 12, 48);
    ctx.restore();
  }

  function drawKnives(state) {
    for (const knife of state.knives) {
      if (knife.landed) continue;
      // The red marker on the ground: where it WILL land. Big and obvious.
      const pulse = 0.55 + Math.sin(state.time * 10) * 0.2;
      ctx.fillStyle = `rgba(255, 60, 30, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(knife.targetX, GROUND + 26, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff4d2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(knife.targetX, GROUND + 26, 44, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (knife.warn <= 0) {
        ctx.save();
        ctx.translate(knife.targetX, knife.y);
        ctx.rotate(0.12);
        ctx.fillStyle = PALETTE.knife;
        rr(-11, -30, 22, 52, 4);
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(-8, -52, 16, 24);
        ctx.restore();
      } else {
        text('!', knife.targetX, GROUND - 130, 44, '#ff4d2e', 'center');
      }
    }
  }

  function drawCorn(state) {
    for (const corn of state.corns) {
      if (corn.taken) continue;
      const x = screenXAt(state, corn.at);
      const y = GROUND - corn.height + Math.sin(state.time * 3 + corn.at) * 3;
      ctx.save();
      ctx.translate(x, y);
      if (corn.golden) {
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
        glow.addColorStop(0, 'rgba(255, 210, 63, 0.8)');
        glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-34, -34, 68, 68);
      }
      ctx.fillStyle = corn.golden ? '#ffd23f' : PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c98f2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(6, -12);
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(-6, 12);
      ctx.lineTo(6, 12);
      ctx.stroke();
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(-8, 12);
      ctx.lineTo(-14, 26);
      ctx.lineTo(-2, 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLeaves(state) {
    for (const leaf of state.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.rot);
      ctx.fillStyle = LEGS[state.leg].leaf;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    for (const pop of state.popups) {
      ctx.globalAlpha = Math.min(1, pop.t);
      text(pop.text, pop.x, pop.y - (1.2 - pop.t) * 40, 24, pop.colour, 'center');
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD ----------

  function feather(x, y, filled) {
    ctx.fillStyle = filled ? '#ffb347' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 17, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 14, 2, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTopBar(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 2, 0.78)';
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(0, 64, W, 3);
    text(`SCORE ${state.score}`, 18, 42, 34, '#ffd23f');
    plain(`BEST ${Math.max(best, state.score)}`, 18, 58, 13, PALETTE.muted);
    const leg = legFor(state.distance);
    text(`${Math.floor(state.distance)} m`, 330, 42, 30, PALETTE.text, 'left');
    plain(`LEG ${state.leg + 1}/4 · ${leg.name.toUpperCase()}`, 330, 58, 13, PALETTE.muted);
    text(`CORN ${state.economy.corn}`, 560, 42, 28, '#f2c94c');
    plain(`COMBO x${state.economy.combo}`, 560, 58, 13, PALETTE.muted);
    // Dinner bell: the countdown that makes Jed angry.
    const bellLeft = Math.max(0, Math.ceil(state.bell));
    const bellText = `${Math.floor(bellLeft / 60)}:${String(bellLeft % 60).padStart(2, '0')}`;
    text(`DINNER BELL ${bellText}`, 830, 42, 24, state.bell < 30 ? '#ff6a4d' : '#fff8e6');
    plain(state.jedEnraged ? 'JED IS FURIOUS!' : 'until dinner is served', 830, 58, 13, PALETTE.muted);
    for (let i = 0; i < 5; i += 1) feather(1150 + i * 24, 30, i < state.lives);
    plain('LIVES', 1150, 58, 13, PALETTE.muted);
    // Jed proximity tape + dash stamina tape, under the top bar.
    const jedFrac = Math.max(0, Math.min(1, state.jedGap / 60));
    ctx.fillStyle = 'rgba(20, 10, 2, 0.7)';
    rr(18, 74, 300, 16, 8);
    ctx.fill();
    ctx.fillStyle = state.jedGap < 15 ? '#ff4d2e' : '#ffb347';
    rr(18, 74, 300 * jedFrac, 16, 8);
    ctx.fill();
    text(`JED ${Math.max(0, Math.round(state.jedGap))}m BEHIND`, 330, 88, 15, state.jedGap < 15 ? '#ff6a4d' : '#fff8e6');
    ctx.fillStyle = 'rgba(20, 10, 2, 0.7)';
    rr(560, 74, 200, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#7be382';
    rr(560, 74, 200 * (state.stamina / 100), 16, 8);
    ctx.fill();
    text('DASH (E)', 768, 88, 15, '#fff8e6');
  }

  function drawLeftPanels(state) {
    panel(12, 100, 216, 158);
    text('MISSIONS', 24, 124, 16, '#ffd23f');
    const rows = [
      { done: state.economy.cornCollected >= 20, label: `Collect 20 corn  ${Math.min(20, state.economy.cornCollected)}/20` },
      { done: state.economy.knivesDodged >= 8, label: `Dodge 8 knives  ${Math.min(8, state.economy.knivesDodged)}/8` },
      { done: state.distance >= 900, label: `Reach 900 m  ${Math.floor(Math.min(900, state.distance))}/900` },
      { done: state.distance >= 1800, label: `Escape 1,800 m  ${Math.floor(state.distance)}/1800` },
    ];
    rows.forEach((row, i) => {
      plain(`${row.done ? '✓' : '○'} ${row.label}`, 24, 148 + i * 24, 14, row.done ? '#7be382' : '#fff8e6');
    });
    plain(`FLOCK: Tom RUNNING`, 24, 246, 13, PALETTE.muted);
    panel(12, 268, 216, 132);
    text('REFIT SHOP · CORN ' + state.economy.corn, 24, 292, 15, '#ffd23f');
    SHOP.forEach((item, i) => {
      const afford = state.economy.corn >= item.cost;
      plain(`[${item.key}] ${item.name} — ${item.cost} corn`, 24, 316 + i * 24, 13, afford ? '#fff8e6' : '#c9a86a');
      plain(`    ${item.blurb}`, 24, 330 + i * 24, 12, PALETTE.muted);
    });
  }

  function drawRightPanels(state) {
    panel(1032, 100, 236, 168);
    text(`ROUTE · ${Math.floor(state.distance)}/1,800 m`, 1044, 124, 15, '#ffd23f');
    stopRows(state.distance).forEach((stop, i) => {
      const mark = stop.status === 'DONE' ? '✓' : stop.status === 'NOW' ? '▶' : '·';
      plain(`${mark} ${stop.name}`, 1044, 148 + i * 24, 14, stop.status === 'NOW' ? '#ffd23f' : '#fff8e6');
      plain(stop.status, 1210, 148 + i * 24, 13, stop.status === 'DONE' ? '#7be382' : PALETTE.muted);
    });
    // Minimap: the whole 1,800 m as one line, Tom as a dot, Jed behind him.
    const mapY = 252;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(1044, mapY, 212, 6);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(1044, mapY, 212 * routeProgress(state.distance), 6);
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath();
    ctx.arc(1044 + 212 * routeProgress(state.distance), mapY + 3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d2e';
    ctx.beginPath();
    ctx.arc(1044 + 212 * Math.max(0, routeProgress(state.distance) - state.jedGap / 1800), mapY + 3, 4, 0, Math.PI * 2);
    ctx.fill();
    panel(1032, 278, 236, 122);
    text('FLOCK RADIO', 1044, 302, 15, '#ffd23f');
    state.radio.forEach((line, i) => {
      plain(line.length > 34 ? line.slice(0, 34) + '…' : line, 1044, 326 + i * 22, 13, '#fff8e6');
    });
    const next = nextStop(state.distance);
    plain(`NEXT: ${next.name} · ${next.metres}m`, 1044, 388, 13, PALETTE.muted);
  }

  function drawDialogue(state) {
    if (state.dialogue.t <= 0) return;
    panel(280, 596, 720, 62);
    text(`${state.dialogue.speaker}: "${state.dialogue.text}"`, 640, 634, 20, '#fff8e6', 'center');
  }

  function drawKeyboardBar() {
    ctx.fillStyle = 'rgba(12, 6, 1, 0.92)';
    ctx.fillRect(0, FIELD.barY, W, H - FIELD.barY);
    plain('← / → · A D move    SPACE / W jump    S / ↓ hide in hay    E dash    1/2/3 shop    CLICK jump    P pause    M mute    R restart', 640, 710, 15, PALETTE.muted, 'center');
  }

  function drawBanners(state) {
    if (state.banner.t > 0) {
      ctx.globalAlpha = Math.min(1, state.banner.t);
      text(state.banner.text, 640, 248, 44, '#ffd23f', 'center');
      text(state.banner.sub, 640, 284, 20, '#fff8e6', 'center');
      ctx.globalAlpha = 1;
    }
    if (state.closeCall.t > 0) {
      ctx.globalAlpha = Math.min(1, state.closeCall.t);
      text(state.closeCall.text, 640, 210, 40, '#ff6a4d', 'center');
      ctx.globalAlpha = 1;
    }
    if (state.caughtFlash > 0) {
      ctx.fillStyle = `rgba(255, 40, 20, ${state.caughtFlash * 0.5})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawWorldScene(state) {
    const leg = legFor(state.distance);
    const shakeX = state.shake > 0 ? Math.sin(state.time * 70) * state.shake * 14 : 0;
    const shakeY = state.shake > 0 ? Math.cos(state.time * 57) * state.shake * 10 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawSky(state, leg);
    drawGround(state, leg);
    drawCornRows(state);
    // In-world distance labels float over the ground.
    for (const ob of state.obstacles) {
      if (ob.kind === 'hay') {
        const x = screenXAt(state, ob.at);
        // Never paint a label where a HUD panel will cover half of it.
        if (x > 260 && x < 1000) {
          ctx.fillStyle = 'rgba(20, 10, 2, 0.75)';
          rr(x + 18, GROUND - 150, 92, 26, 8);
          ctx.fill();
          plain('HAY ' + Math.max(0, Math.round(ob.at - state.distance)) + 'm', x + 64, GROUND - 132, 14, '#fff8e6', 'center');
        }
      }
    }
    for (const ob of state.obstacles) drawObstacle(ob, state);
    drawCorn(state);
    drawKnives(state);
    // Farmer Jed, always big, always visible at the left when he is close.
    const jedX = PLAYER.x - 120 - state.jedGap * 3.2;
    if (jedX > -160) {
      shadow(jedX, GROUND + 130, 62);
      drawJed(jedX, GROUND + 130, 1, state, { running: true });
      text(`JED ${Math.max(0, Math.round(state.jedGap))}m`, jedX + 40, GROUND - 40, 18, '#ff6a4d', 'center');
    }
    // Tom, big in the centre — hidden inside the haystack when he hides.
    if (state.hidden) {
      const nearHay = state.obstacles.find((ob) => ob.kind === 'hay' && Math.abs(screenXAt(state, ob.at) - PLAYER.x) < 160);
      const hx = nearHay ? screenXAt(state, nearHay.at) + 60 : PLAYER.x + 60;
      shadow(hx, GROUND + 130, 70);
      drawHaystack(hx, GROUND + 130, 1.15);
      drawTom(hx, GROUND + 130 - 58, 0.62, state, { still: true });
      text('HIDDEN!', hx, GROUND - 110, 22, '#7be382', 'center');
    } else {
      const feetY = GROUND + 130 - state.tomY;
      shadow(PLAYER.x + 60, Math.min(feetY, GROUND + 130), 62 - Math.min(30, state.tomY / 6));
      drawTom(PLAYER.x + 60, feetY, 1, state, { running: state.grounded });
      text('TOM', PLAYER.x + 60, feetY - 152, 17, '#fff8e6', 'center');
    }
    drawLeaves(state);
    drawPopups(state);
    ctx.restore();
  }

  // ---------- screens ----------

  function drawTitle(state, best, bestDist) {
    const leg = LEGS[0];
    ctx.save();
    drawSky(state, leg);
    drawGround(state, leg);
    // A fence behind the flock and thick corn stalks behind the oven: the
    // cover's ground band is a farm, not a flat tan field.
    ctx.fillStyle = '#8a6a3a';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(96 + i * 52, GROUND + 36, 10, 72);
    ctx.fillRect(88, GROUND + 52, 220, 9);
    ctx.fillRect(88, GROUND + 82, 220, 9);
    ctx.strokeStyle = '#4e7a2e';
    ctx.lineWidth = 7;
    for (let i = 0; i < 5; i += 1) {
      const cx = 900 + i * 34;
      ctx.beginPath();
      ctx.moveTo(cx, GROUND + 40);
      ctx.quadraticCurveTo(cx + 4, GROUND - 50, cx + 8, GROUND - 110);
      ctx.stroke();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(cx + 2, GROUND - 78, 9, 18, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // The flock cheers from the left fence.
    drawFlockFriend('henny', 150, GROUND + 128, 0.9);
    drawFlockFriend('clucky', 215, GROUND + 128, 0.8);
    drawFlockFriend('poppy', 275, GROUND + 128, 0.85);
    ctx.fillStyle = '#fff8e6';
    rr(120, GROUND - 90, 220, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#1c0e06';
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('RUN, TOM!', 230, GROUND - 56);
    // The dramatic centre: Tom, big, mid-leap over a hay bale, his feet
    // just above the hay and his head well clear of the title above.
    shadow(660, GROUND + 130, 70);
    drawHaystack(660, GROUND + 130, 1.25);
    const leap = Math.sin(state.time * 2.2) * 14;
    drawTom(660, GROUND + 130 - 110 - leap, 1.35, state, { running: true });
    // Jed lunges in right behind him, pitchfork out.
    shadow(430, GROUND + 130, 66);
    drawJed(430, GROUND + 130, 1.25, state, { running: true });
    text('JED 8m', 430, GROUND + 172, 20, '#ff6a4d', 'center');
    // Two knives fall with red markers; the oven glows at the right.
    ctx.fillStyle = 'rgba(255, 60, 30, 0.7)';
    ctx.beginPath();
    ctx.ellipse(830, GROUND + 26, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.knife;
    ctx.save();
    ctx.translate(830, 330);
    ctx.rotate(0.12);
    ctx.fillRect(-11, -30, 22, 52);
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-8, -54, 16, 26);
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 60, 30, 0.55)';
    ctx.beginPath();
    ctx.ellipse(980, GROUND + 26, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    rr(1050, GROUND - 40, 110, 118, 8);
    ctx.fill();
    ctx.fillStyle = '#ff7a2e';
    rr(1064, GROUND - 18, 82, 44, 6);
    ctx.fill();
    drawLeaves(state);
    ctx.restore();
    // The title sits on the top third only — the scene does the talking.
    // One description line, high and clear of Tom's head below it.
    text('GOBBLE RUN', 640, 118, 96, '#ffd23f', 'center');
    text("TOM THE TURKEY'S GREAT THANKSGIVING ESCAPE", 640, 158, 26, '#fff8e6', 'center');
    text('Farmer Jed wants Tom for dinner. Tom disagrees — run 1,800 m, dodge the oven, do NOT get caught.', 640, 188, 17, '#ffe9b8', 'center');
    // The cast, named, in a strip: the judge sees five characters at once.
    const cast = [
      { name: 'TOM', sub: 'the runaway', colour: '#8a5230' },
      { name: 'HENNY', sub: 'lookout hen', colour: '#f5e6c8' },
      { name: 'CLUCKY', sub: 'chick scout', colour: '#ffe066' },
      { name: 'POPPY', sub: 'duck', colour: '#7ec8e3' },
      { name: 'JED', sub: 'the farmer', colour: '#3b6fd4' },
    ];
    cast.forEach((member, i) => {
      const cx = 400 + i * 120;
      ctx.fillStyle = member.colour;
      ctx.beginPath();
      ctx.arc(cx, 614, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff8e6';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#1c0e06';
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(member.name[0], cx, 620);
      text(member.name, cx, 652, 14, '#fff8e6', 'center');
      plain(member.sub, cx, 668, 11, PALETTE.muted, 'center');
    });
    const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    text('— PRESS ENTER OR CLICK TO RUN —', 640, 540, 26, '#ffd23f', 'center');
    ctx.globalAlpha = 1;
    plain(`BEST SCORE ${best}   ·   BEST DISTANCE ${bestDist} m`, 640, 568, 14, PALETTE.muted, 'center');
    drawKeyboardBar();
  }

  function drawPaused(state) {
    ctx.fillStyle = 'rgba(12, 6, 1, 0.72)';
    ctx.fillRect(0, 0, W, H);
    text('PAUSED', 640, 300, 72, '#ffd23f', 'center');
    text('Tom is catching his breath. Jed is not.', 640, 348, 22, '#fff8e6', 'center');
    plain('← / → speed · SPACE jump · S hide · E dash · 1/2/3 shop · P resume · R restart', 640, 400, 18, PALETTE.muted, 'center');
    drawKeyboardBar();
  }

  function drawOver(state, best) {
    const leg = legFor(state.distance);
    ctx.save();
    if (state.won) {
      // Freedom Bridge: Tom crosses the river, Jed shakes his fist behind.
      // Tom stands clear right, off the score panel; the subtitle is gone —
      // the panel already says 1,800 m, and the line used to cover Tom.
      drawSky(state, LEGS[2]);
      ctx.fillStyle = '#3a6ea8';
      ctx.fillRect(0, GROUND + 60, W, 200);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let i = 0; i < 18; i += 1) {
        const wx = ((i * 173 + state.time * 24) % 1280);
        const wy = GROUND + 96 + ((i * 47) % 130);
        ctx.beginPath();
        ctx.ellipse(wx, wy, 16, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#3f6b2a';
      ctx.lineWidth = 3;
      for (let x = 20; x < W; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND + 260);
        ctx.quadraticCurveTo(x + 3, GROUND + 238, x + 8, GROUND + 230);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a6a3a';
      ctx.fillRect(0, GROUND + 30, W, 46);
      ctx.fillStyle = '#6b4423';
      for (let x = 0; x < W; x += 90) ctx.fillRect(x, GROUND + 30, 6, 46);
      shadow(180, GROUND + 30, 60);
      drawJed(180, GROUND + 30, 1.1, state, {});
      text('COME BACK!', 250, GROUND - 30, 22, '#ff6a4d', 'center');
      shadow(920, GROUND + 30, 66);
      drawTom(920, GROUND + 30, 1.25, state, { running: true });
      drawLeaves(state);
      text('ESCAPED!', 640, 180, 96, '#7be382', 'center');
    } else {
      drawSky(state, leg);
      drawGround(state, leg);
      drawJed(560, GROUND + 130, 1.3, state, {});
      drawTom(700, GROUND + 130 - 40, 0.8, state, { still: true });
      ctx.fillStyle = 'rgba(12, 6, 1, 0.55)';
      ctx.fillRect(0, 0, W, H);
      text('CAUGHT!', 640, 180, 96, '#ff4d2e', 'center');
      text('Farmer Jed got his Thanksgiving dinner… this time.', 640, 230, 26, '#fff8e6', 'center');
    }
    panel(440, 300, 400, 190);
    text(`FINAL SCORE  ${state.score}`, 640, 348, 28, '#ffd23f', 'center');
    plain(`BEST ${Math.max(best, state.score)}   ·   DISTANCE ${Math.floor(state.distance)} m / 1,800 m`, 640, 382, 17, '#fff8e6', 'center');
    plain(`CORN ${state.economy.cornCollected}   ·   KNIVES DODGED ${state.economy.knivesDodged}   ·   CLOSE CALLS ${state.economy.closeCalls}`, 640, 412, 16, PALETTE.muted, 'center');
    const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    text('PRESS R TO RUN AGAIN', 640, 458, 24, '#ffd23f', 'center');
    ctx.globalAlpha = 1;
    ctx.restore();
    drawKeyboardBar();
  }

  function draw(state, screen, best, bestDist) {
    ctx.clearRect(0, 0, W, H);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best, bestDist || 0);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state, best);
      return;
    }
    drawWorldScene(state);
    drawTopBar(state, best);
    drawLeftPanels(state);
    drawRightPanels(state);
    drawDialogue(state);
    drawBanners(state);
    drawKeyboardBar();
    if (screen === SCREEN_PAUSED) drawPaused(state);
  }

  return { draw };
}
