// Everything the eye sees, drawn on one canvas in a fixed 1280x720 logical field that
// scales to the window. A dusk farmyard in parallax: sunset sky, hills, a barn, fences,
// then the ground the turkey runs on. The turkey, the farmer, the oven, the knives and
// the corn are all drawn from code — no image files — so the game plays offline from
// its own files and the screenshots are renders of the real game.

import { FIELD, PALETTE, TURKEY, RUN, ESCAPE_METERS, PX_PER_METER } from './config.js';
import {
  KIND_BALE,
  KIND_FENCE,
  KIND_KNIFE_FALLING,
  KIND_KNIFE_STUCK,
  KIND_KNIFE_THROWN,
  KIND_OVEN,
  PICK_CORN,
  PICK_FEATHER,
  PICK_PIE,
} from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function scaleContext() {
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawSky(state) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.horizonY);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.horizonY);
    // The low sun, sinking behind the farm.
    ctx.fillStyle = PALETTE.sunGlow;
    ctx.beginPath();
    ctx.arc(1010, 330, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1010, 330, 52, 0, Math.PI * 2);
    ctx.fill();
    // Slow clouds, drifting with the scroll.
    ctx.fillStyle = 'rgba(253, 243, 221, 0.16)';
    for (let index = 0; index < 4; index += 1) {
      const cx = ((index * 380 - state.scroll * 0.12) % (FIELD.width + 320) + FIELD.width + 320) % (FIELD.width + 320) - 160;
      const cy = 70 + index * 52;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 110, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 60, cy + 8, 80, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.horizonY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.horizonY - 46 - Math.sin((x + state.scroll * 0.25) * 0.004) * 34);
    }
    ctx.lineTo(FIELD.width, FIELD.horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.horizonY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.horizonY - 18 - Math.sin((x + state.scroll * 0.45) * 0.006 + 2) * 22);
    }
    ctx.lineTo(FIELD.width, FIELD.horizonY);
    ctx.closePath();
    ctx.fill();
    // The barn, sliding past in the middle distance, and a bare autumn tree.
    const barnX = ((920 - state.scroll * 0.45) % 1500 + 1500) % 1500 - 110;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, FIELD.horizonY - 108, 150, 108);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 12, FIELD.horizonY - 108);
    ctx.lineTo(barnX + 75, FIELD.horizonY - 152);
    ctx.lineTo(barnX + 162, FIELD.horizonY - 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.skyLow;
    ctx.fillRect(barnX + 58, FIELD.horizonY - 62, 34, 62);
    // An autumn tree with a round orange canopy, sliding past in the middle distance.
    const treeX = ((420 - state.scroll * 0.45) % 1500 + 1500) % 1500 - 110;
    ctx.strokeStyle = PALETTE.tree;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(treeX, FIELD.horizonY);
    ctx.lineTo(treeX + 8, FIELD.horizonY - 62);
    ctx.stroke();
    ctx.fillStyle = '#c96a1e';
    ctx.beginPath();
    ctx.arc(treeX - 22, FIELD.horizonY - 78, 26, 0, Math.PI * 2);
    ctx.arc(treeX + 26, FIELD.horizonY - 84, 30, 0, Math.PI * 2);
    ctx.arc(treeX + 4, FIELD.horizonY - 104, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e07b2e';
    ctx.beginPath();
    ctx.arc(treeX - 8, FIELD.horizonY - 92, 20, 0, Math.PI * 2);
    ctx.arc(treeX + 16, FIELD.horizonY - 98, 16, 0, Math.PI * 2);
    ctx.fill();
    // A few birds crossing the sunset, and bushes on the near hill.
    ctx.strokeStyle = 'rgba(24, 16, 34, 0.8)';
    ctx.lineWidth = 3;
    for (let index = 0; index < 3; index += 1) {
      const bx = ((index * 430 + 180 - state.scroll * 0.3) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
      const by = 96 + index * 44;
      const flap = Math.sin(state.time * 6 + index * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx - 4, by - 6 - flap, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 6 - flap, bx + 12, by);
      ctx.stroke();
    }
    ctx.fillStyle = '#2e1a33';
    for (let index = 0; index < 5; index += 1) {
      const bushX = ((index * 290 + 60 - state.scroll * 0.45) % (FIELD.width + 160) + FIELD.width + 160) % (FIELD.width + 160) - 80;
      ctx.beginPath();
      ctx.arc(bushX, FIELD.horizonY - 6, 18, 0, Math.PI * 2);
      ctx.arc(bushX + 20, FIELD.horizonY - 4, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Fence posts and grass tufts scrolling with the world.
    ctx.fillStyle = PALETTE.fence;
    const spacing = 130;
    const offset = -(state.scroll % spacing);
    for (let x = offset; x < FIELD.width + spacing; x += spacing) {
      ctx.fillRect(x, FIELD.groundY - 44, 8, 44);
      ctx.fillRect(x - 62, FIELD.groundY - 34, 130, 6);
      ctx.fillRect(x - 62, FIELD.groundY - 18, 130, 6);
    }
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 2;
    for (let x = offset + 40; x < FIELD.width + spacing; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 22);
      ctx.lineTo(x - 5, FIELD.groundY + 10);
      ctx.moveTo(x + 6, FIELD.groundY + 22);
      ctx.lineTo(x + 10, FIELD.groundY + 8);
      ctx.stroke();
    }
  }

  function drawTurkey(state) {
    const turkey = state.turkey;
    const cycle = state.runCycle;
    const sliding = turkey.slideTimer > 0;
    if (turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return; // Mercy blink.
    const cx = turkey.x + TURKEY.width / 2;
    const feetY = turkey.y;
    const squash = turkey.grounded ? 1 + Math.sin(cycle * 2) * 0.04 : 1;
    ctx.save();
    ctx.translate(cx, feetY);
    if (!turkey.grounded) ctx.rotate(-0.12);
    if (sliding) ctx.scale(1.25, 0.62);
    else ctx.scale(1, squash);
    // Tail fan, fanned behind.
    for (let index = 0; index < 5; index += 1) {
      const angle = -0.9 + index * 0.45;
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(angle - Math.PI / 2 + 0.5);
      ctx.fillStyle = PALETTE.turkeyTail[index];
      ctx.beginPath();
      ctx.ellipse(0, -16, 9, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body and belly.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -30, 32, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBelly;
    ctx.beginPath();
    ctx.ellipse(8, -24, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping with the run.
    const flap = turkey.grounded ? Math.sin(cycle) * 0.5 : -0.9;
    ctx.save();
    ctx.translate(-4, -32);
    ctx.rotate(flap);
    ctx.fillStyle = '#6e3a1c';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 18, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Legs: alternating strides on the ground, tucked in the air.
    ctx.strokeStyle = PALETTE.turkeyLeg;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const stride = turkey.grounded ? Math.sin(cycle) * 10 : 4;
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-8 + stride, 0);
    ctx.moveTo(8, -10);
    ctx.lineTo(8 - stride, 0);
    ctx.stroke();
    // Head, beak, wattle and a very determined eye.
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(26, -56, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(36, -58);
    ctx.lineTo(50, -53);
    ctx.lineTo(36, -50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(34, -46, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(29, -60, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    const gapPx = state.farmerGap * PX_PER_METER;
    // Too far back to see: he is off the left edge entirely. Close in, he stands
    // at the left edge in full view, so the chase is always visible.
    if (gapPx > 1100 && state.farmerThrowIn >= 1.1) return;
    let fx = Math.max(TURKEY.x - gapPx - 90, 0);
    if (fx < -120 || fx > FIELD.width) return;
    const cycle = state.runCycle * 1.15;
    const feetY = FIELD.groundY;
    ctx.save();
    ctx.translate(fx + 45, feetY);
    const stride = Math.sin(cycle) * 12;
    // Legs in overalls, mid-stride.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + stride, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - stride, 0);
    ctx.stroke();
    // Shirt and overall straps.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-16, -96, 34, 46);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-12, -96, 6, 46);
    ctx.fillRect(8, -96, 6, 46);
    // Pitchfork raised in the throwing hand.
    ctx.save();
    ctx.translate(24, -88);
    ctx.rotate(state.farmerThrowIn < 1.1 ? -0.9 : -0.35);
    ctx.strokeStyle = PALETTE.farmerPitchfork;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(0, -34);
    ctx.moveTo(-10, -34);
    ctx.lineTo(-10, -48);
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -50);
    ctx.moveTo(10, -34);
    ctx.lineTo(10, -48);
    ctx.stroke();
    ctx.restore();
    // Head, angry brows, straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, -110, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-6, -118, 12, 3);
    ctx.beginPath();
    ctx.arc(8, -112, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -122, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -136, 24, 15);
    ctx.restore();
  }

  function drawOven(state, item) {
    const flicker = Math.sin(state.time * 11 + item.x * 0.05) * 0.5 + 0.5;
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, item.x, item.y, item.width, item.height, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenDoor;
    roundRect(ctx, item.x + 10, item.y + 12, item.width - 20, item.height - 22, 5);
    ctx.fill();
    // The fire lives inside the oven door: dinner is being prepared in there.
    // (No flames above the roof: the turkey jumps over the top.)
    ctx.save();
    roundRect(ctx, item.x + 16, item.y + 22, item.width - 32, 24, 4);
    ctx.clip();
    for (let index = 0; index < 3; index += 1) {
      const flameH = 12 + flicker * 10 + index * 2;
      ctx.fillStyle = PALETTE.flame[index % 3];
      ctx.beginPath();
      ctx.moveTo(item.x + 20 + index * 14, item.y + 46);
      ctx.lineTo(item.x + 27 + index * 14, item.y + 46 - flameH);
      ctx.lineTo(item.x + 34 + index * 14, item.y + 46);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = `rgba(255, 140, 26, ${0.25 + flicker * 0.2})`;
    roundRect(ctx, item.x + 16, item.y + 22, item.width - 32, 24, 4);
    ctx.fill();
    // Chimney with a curl of smoke.
    ctx.fillStyle = '#191b21';
    ctx.fillRect(item.x + item.width - 24, item.y - 22, 14, 22);
    ctx.fillStyle = 'rgba(223, 230, 238, 0.5)';
    ctx.beginPath();
    ctx.arc(item.x + item.width - 17, item.y - 30 - Math.sin(state.time * 2) * 4, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawKnife(state, item) {
    ctx.save();
    ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
    if (item.kind === KIND_KNIFE_THROWN) ctx.rotate(state.time * 9);
    else if (item.kind === KIND_KNIFE_FALLING) ctx.rotate(0.5);
    else ctx.rotate(-0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-item.width / 2, -5);
    ctx.lineTo(item.width / 2 - 8, -5);
    ctx.lineTo(item.width / 2, 0);
    ctx.lineTo(item.width / 2 - 8, 5);
    ctx.lineTo(-item.width / 2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-item.width / 2 + 4, -3, item.width / 2, 2);
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-item.width / 2 - 12, -6, 14, 12);
    ctx.restore();
  }

  function drawObstacle(state, item) {
    if (item.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(item.x, item.y, 8, item.height);
      ctx.fillRect(item.x + item.width - 8, item.y, 8, item.height);
      ctx.fillRect(item.x - 4, item.y + 10, item.width + 8, 7);
      ctx.fillRect(item.x - 4, item.y + 30, item.width + 8, 7);
    } else if (item.kind === KIND_BALE) {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a87a22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 4, item.height / 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.kind === KIND_OVEN) {
      drawOven(state, item);
    } else {
      drawKnife(state, item);
    }
  }

  function drawPickup(state, item) {
    const bob = Math.sin(item.bob) * 4;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;
    if (item.kind === PICK_CORN) {
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 8);
      ctx.lineTo(cx - 22, cy + 18);
      ctx.lineTo(cx - 8, cy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 12, 16, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a41e';
      for (let row = -1; row <= 1; row += 1) {
        for (let col = -1; col <= 1; col += 1) {
          ctx.beginPath();
          ctx.arc(cx + col * 6, cy + row * 8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (item.kind === PICK_PIE) {
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 12);
      ctx.lineTo(cx + 16, cy + 12);
      ctx.lineTo(cx, cy - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a4b26';
      ctx.fillRect(cx - 16, cy + 8, 32, 5);
      ctx.fillStyle = '#fdf3dd';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === PICK_FEATHER) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.6 + Math.sin(item.bob) * 0.15);
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8892e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 22);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      if (!particle.active) continue;
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function heart(x, y, size, filled) {
    ctx.fillStyle = filled ? PALETTE.danger : 'rgba(253, 243, 221, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.4);
    ctx.bezierCurveTo(x - size, y - size * 0.4, x - size * 0.4, y - size, x, y - size * 0.3);
    ctx.bezierCurveTo(x + size * 0.4, y - size, x + size, y - size * 0.4, x, y + size * 0.4);
    ctx.fill();
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 14, 300, 86, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, 16, 14, 300, 86, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', 32, 38);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(String(Math.floor(state.score)), 32, 70);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(`BEST ${Math.floor(Math.max(best, state.score))}`, 190, 38);
    ctx.fillText(`LEVEL ${state.level}`, 190, 62);
    ctx.fillText('SPACE jump ×2   ↓ slide   P pause', 32, 92);

    // Distance to the woods, centre top.
    const progress = Math.min(1, state.distance / ESCAPE_METERS);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 440, 14, 400, 60, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m  /  ${ESCAPE_METERS} m TO THE WOODS`, 640, 38);
    ctx.fillStyle = 'rgba(253, 243, 221, 0.25)';
    roundRect(ctx, 456, 48, 368, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    roundRect(ctx, 456, 48, 368 * progress, 12, 6);
    ctx.fill();
    // A little pine at the end of the road: the woods the turkey is running to.
    ctx.fillStyle = PALETTE.good;
    ctx.beginPath();
    ctx.moveTo(838, 44);
    ctx.lineTo(830, 58);
    ctx.lineTo(846, 58);
    ctx.closePath();
    ctx.moveTo(838, 52);
    ctx.lineTo(829, 64);
    ctx.lineTo(847, 64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b3a1e';
    ctx.fillRect(836, 64, 4, 6);

    // Lives and the farmer, right top.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 964, 14, 300, 86, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 980, 38);
    for (let index = 0; index < 3; index += 1) heart(1000 + index * 30, 52, 11, index < state.lives);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('FARMER', 980, 86);
    const danger = 1 - Math.max(0, state.farmerGap) / RUN.farmerGapStart;
    ctx.fillStyle = 'rgba(253, 243, 221, 0.25)';
    roundRect(ctx, 1060, 74, 188, 12, 6);
    ctx.fill();
    ctx.fillStyle = danger > 0.66 ? PALETTE.danger : PALETTE.panelEdge;
    roundRect(ctx, 1060, 74, 188 * danger, 12, 6);
    ctx.fill();
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, width, height, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(24, 16, 34, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 118, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('🦃  THANKSGIVING IS COMING  🦃', 640, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.fillText('GOBBLE DASH', 640, 252);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('The farmer is coming. Run 1,000 m to the woods', 640, 296);
    ctx.fillText('and do NOT become dinner.', 640, 326);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText('SPACE / CLICK — jump (twice in the air)', 640, 378);
    ctx.fillText('↓ — slide under the carving knives', 640, 408);
    ctx.fillText('🌽 corn slows the farmer  •  🥧 pie +25  •  feather +50', 640, 438);
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('Press SPACE or click to run!', 640, 492);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(`Best score: ${best}`, 640, 524);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(24, 16, 34, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 250, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.fillText('PAUSED', 640, 322);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('Press P to keep running', 640, 368);
  }

  function drawOver(state, best) {
    const escaped = state.phase === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(20, 48, 24, 0.55)' : 'rgba(48, 16, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(330, 130, 620, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? PALETTE.good : PALETTE.danger;
    ctx.font = 'bold 72px Arial, sans-serif';
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 232);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(
      escaped
        ? 'You made it to the woods — no Thanksgiving dinner today!'
        : `The farmer got you at ${Math.floor(state.distance)} m.`,
      640,
      282,
    );
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(`Distance: ${Math.floor(state.distance)} m   •   Score: ${Math.floor(state.score)}`, 640, 330);
    ctx.fillText(`Best score: ${Math.floor(Math.max(best, state.score))}`, 640, 362);
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('Press SPACE or click to run again', 640, 428);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(escaped ? '🦃🌲  Free at last  🌲🦃' : '🦃  The oven was already hot…  🔪', 640, 486);
  }

  function draw(state, screen, best) {
    fit();
    scaleContext();
    drawSky(state);
    drawHills(state);
    drawGround(state);
    for (const item of state.pickups) if (item.active) drawPickup(state, item);
    for (const item of state.obstacles) if (item.active) drawObstacle(state, item);
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawHud(state, best);
      drawTitle(state, best);
    } else if (screen === SCREEN_PLAY) {
      drawHud(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, best);
      drawOver(state, best);
    }
  }

  return { draw };
}
