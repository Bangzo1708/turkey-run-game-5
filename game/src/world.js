// The game's rules and state, with no drawing and no browser in it: the turkey, the
// scrolling farm, the farmer closing in, the obstacles and pickups, the score, the lives
// and the escape. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (sounds, announcements) without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns: every moving thing
// comes from a pool made at boot.

import {
  ESCAPE_METERS,
  FIELD,
  LEVEL,
  LIVES,
  OBSTACLE,
  PICKUP,
  POOL_SIZE,
  PX_PER_METER,
  RUN,
  TURKEY,
} from './config.js';
import { randomInt, randomPick } from './random.js';

export const KIND_FENCE = 0;
export const KIND_BALE = 1;
export const KIND_OVEN = 2;
export const KIND_KNIFE_STUCK = 3;
export const KIND_KNIFE_THROWN = 4;
export const KIND_KNIFE_FALLING = 5;

export const PICK_CORN = 0;
export const PICK_PIE = 1;
export const PICK_FEATHER = 2;

export const EVENT_JUMP = 1;
export const EVENT_STUMBLE = 2;
export const EVENT_PICKUP = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_SLIDE = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function turkeyBox(state) {
  const sliding = state.slideTimer > 0;
  const height = sliding ? TURKEY.height * 0.55 : TURKEY.height;
  return {
    x: state.turkey.x,
    y: state.turkey.y - height,
    width: TURKEY.width,
    height,
  };
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x,
    y: FIELD.groundY,
    vy: 0,
    grounded: true,
    jumpsUsed: 0,
    slideTimer: 0,
    invulnerable: 0,
  };
  const obstacles = [];
  const pickups = [];
  const particles = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, vy: 0, stuck: false, hit: false });
    pickups.push({ active: false, kind: PICK_CORN, x: 0, y: 0, width: 0, height: 0, bob: 0 });
    particles.push({ active: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff' });
  }
  const state = {
    turkey,
    obstacles,
    pickups,
    particles,
    scroll: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    level: 1,
    speed: RUN.startSpeed,
    farmerGap: RUN.farmerGapStart,
    farmerThrowIn: 6,
    nextSpawnAt: 14,
    phase: 'run',
    time: 0,
    runCycle: 0,
  };

  function reset() {
    turkey.y = FIELD.groundY;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.jumpsUsed = 0;
    turkey.slideTimer = 0;
    turkey.invulnerable = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    for (const item of particles) item.active = false;
    state.scroll = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = RUN.startSpeed;
    state.farmerGap = RUN.farmerGapStart;
    state.farmerThrowIn = 6;
    state.nextSpawnAt = 14;
    state.phase = 'run';
    state.time = 0;
    state.runCycle = 0;
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) {
      if (!obstacles[index].active) return obstacles[index];
    }
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) {
      if (!pickups[index].active) return pickups[index];
    }
    return null;
  }

  function freeParticle() {
    for (let index = 0; index < particles.length; index += 1) {
      if (!particles[index].active) return particles[index];
    }
    return null;
  }

  function burst(x, y, color, count, speed, kind) {
    for (let index = 0; index < count; index += 1) {
      const particle = freeParticle();
      if (particle === null) return;
      const angle = random() * Math.PI * 2;
      const power = speed * (0.4 + random() * 0.8);
      particle.active = true;
      particle.kind = kind;
      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * power;
      particle.vy = Math.sin(angle) * power - speed * 0.4;
      particle.maxLife = 0.5 + random() * 0.6;
      particle.life = particle.maxLife;
      particle.size = 3 + random() * 5;
      particle.color = color;
    }
  }

  function spawnObstacle(kind, x) {
    const item = freeObstacle();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.hit = false;
    item.stuck = false;
    item.vy = 0;
    item.x = x;
    if (kind === KIND_FENCE) {
      item.width = OBSTACLE.fence.width;
      item.height = OBSTACLE.fence.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_BALE) {
      item.width = OBSTACLE.bale.width;
      item.height = OBSTACLE.bale.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_OVEN) {
      item.width = OBSTACLE.oven.width;
      item.height = OBSTACLE.oven.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_KNIFE_STUCK) {
      item.width = OBSTACLE.knifeGround.width;
      item.height = OBSTACLE.knifeGround.height;
      item.y = FIELD.groundY - item.height;
      item.stuck = true;
    } else if (kind === KIND_KNIFE_THROWN) {
      item.width = OBSTACLE.knifeThrow.width;
      item.height = OBSTACLE.knifeThrow.height;
      item.y = FIELD.groundY - OBSTACLE.knifeThrow.heightAboveGround;
    } else {
      item.width = OBSTACLE.knifeFall.width;
      item.height = OBSTACLE.knifeFall.height;
      item.y = -item.height;
      item.vy = OBSTACLE.knifeFall.fallSpeed;
    }
  }

  function spawnPickup(kind, x, heightAboveGround) {
    const item = freePickup();
    if (item === null) return;
    const size = kind === PICK_CORN ? PICKUP.corn.size : kind === PICK_PIE ? PICKUP.pie.size : PICKUP.feather.size;
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.width = size;
    item.height = size;
    item.y = FIELD.groundY - heightAboveGround - size;
    item.bob = random() * Math.PI * 2;
  }

  function spawnPattern() {
    const level = state.level;
    const roll = random();
    const x = FIELD.width + 60;
    if (roll < 0.3) {
      // A lone hurdle: fence, bale or oven, with corn arcing over it.
      const kind = randomPick(random, [KIND_FENCE, KIND_BALE, KIND_OVEN]);
      spawnObstacle(kind, x);
      spawnPickup(PICK_CORN, x + 10, PICKUP.highY);
      spawnPickup(PICK_CORN, x + 52, PICKUP.lowY);
    } else if (roll < 0.52) {
      // Two hurdles close together: a jump, a landing, a jump.
      spawnObstacle(randomPick(random, [KIND_FENCE, KIND_BALE]), x);
      spawnObstacle(randomPick(random, [KIND_FENCE, KIND_OVEN]), x + 330);
      spawnPickup(PICK_PIE, x + 165, PICKUP.highY);
    } else if (roll < 0.68) {
      // A knife drops from the sky and sticks in the dirt ahead.
      spawnObstacle(KIND_KNIFE_FALLING, x + 120);
      spawnPickup(PICK_CORN, x, PICKUP.lowY);
      spawnPickup(PICK_CORN, x + 44, PICKUP.lowY);
    } else if (roll < 0.84) {
      // A corn trail low to the ground, easy eating while running.
      for (let index = 0; index < 4; index += 1) spawnPickup(PICK_CORN, x + index * 52, PICKUP.lowY);
      if (level >= 3) spawnObstacle(KIND_BALE, x + 260);
    } else {
      // A golden feather high up: worth a full jump, and a pie behind it.
      spawnPickup(PICK_FEATHER, x + 40, PICKUP.highY + 24);
      spawnPickup(PICK_PIE, x + 130, PICKUP.lowY);
      if (level >= 2) spawnObstacle(KIND_FENCE, x + 230);
    }
    const gap = Math.max(
      OBSTACLE.gapFloor,
      randomInt(random, OBSTACLE.gapMin, OBSTACLE.gapMax) - OBSTACLE.gapShrinkPerLevel * (level - 1),
    );
    state.nextSpawnAt = state.distance + gap / PX_PER_METER;
  }

  function stumble() {
    state.lives -= 1;
    state.farmerGap -= RUN.farmerGainOnStumble;
    turkey.invulnerable = TURKEY.invulnerable;
    burst(turkey.x + TURKEY.width / 2, turkey.y - 30, '#f2c14e', 14, 260, 1);
    burst(turkey.x + TURKEY.width / 2, turkey.y - 30, '#e5534b', 8, 200, 1);
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.phase = 'caught';
      return EVENT_STUMBLE | EVENT_CAUGHT;
    }
    return EVENT_STUMBLE;
  }

  function step(dt, input, demo) {
    if (state.phase !== 'run') return 0;
    let events = 0;
    state.time += dt;
    state.runCycle += dt * (state.speed / 40);

    // The turkey's own vertical motion: jump, double jump, gravity, landing dust.
    if (input.jump && turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.jumpsUsed = 1;
      events |= EVENT_JUMP;
    } else if (input.jump && !turkey.grounded && turkey.jumpsUsed < 2) {
      turkey.vy = TURKEY.doubleJumpVelocity;
      turkey.jumpsUsed = 2;
      events |= EVENT_JUMP;
      burst(turkey.x + TURKEY.width / 2, turkey.y, '#fdf3dd', 6, 120, 0);
    }
    if (input.slide && turkey.grounded && turkey.slideTimer <= 0) {
      turkey.slideTimer = TURKEY.slideTime;
      events |= EVENT_SLIDE;
    }
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY) {
        turkey.y = FIELD.groundY;
        turkey.vy = 0;
        turkey.grounded = true;
        turkey.jumpsUsed = 0;
        burst(turkey.x + 10, FIELD.groundY, '#c98a3a', 7, 130, 0);
      }
    }
    if (turkey.slideTimer > 0) turkey.slideTimer -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    // The world scrolls; speed and level grow with distance.
    state.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + state.distance * RUN.speedPerMeter);
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.distance / LEVEL.meters));
    const dx = state.speed * dt;
    state.scroll += dx;
    state.distance = state.scroll / PX_PER_METER;
    state.score += dx / PX_PER_METER;

    if (state.distance >= state.nextSpawnAt) spawnPattern();

    // The farmer throws a carving knife every few seconds, once the run is going —
    // only while the turkey is on the ground, so a throw is always dodgeable.
    state.farmerThrowIn -= dt;
    if (state.farmerThrowIn <= 0 && state.distance > 60 && turkey.grounded) {
      spawnObstacle(KIND_KNIFE_THROWN, 120);
      state.farmerThrowIn = 8 + random() * 5;
    }

    const box = turkeyBox(state);

    for (const item of state.obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_THROWN) {
        item.x += OBSTACLE.knifeThrow.speed * dt - dx;
      } else if (item.kind === KIND_KNIFE_FALLING) {
        item.y += item.vy * dt;
        item.x -= dx * 0.4;
        if (item.y >= FIELD.groundY - item.height) {
          item.y = FIELD.groundY - item.height;
          item.kind = KIND_KNIFE_STUCK;
          item.stuck = true;
          burst(item.x + 10, FIELD.groundY, '#8a6a3a', 8, 150, 0);
        }
      } else {
        item.x -= dx;
      }
      if (item.x + item.width < -80) {
        item.active = false;
        continue;
      }
      if (!item.hit && turkey.invulnerable <= 0 && overlaps(box, item)) {
        item.hit = true;
        events |= stumble();
        if (state.phase !== 'run') return events;
      }
    }

    for (const item of state.pickups) {
      if (!item.active) continue;
      item.x -= dx;
      item.bob += dt * 4;
      if (item.x + item.width < -80) {
        item.active = false;
        continue;
      }
      if (overlaps(box, item)) {
        item.active = false;
        const points = item.kind === PICK_CORN ? PICKUP.corn.points : item.kind === PICK_PIE ? PICKUP.pie.points : PICKUP.feather.points;
        state.score += points;
        state.farmerGap = Math.min(RUN.farmerGapStart, state.farmerGap + (item.kind === PICK_CORN ? RUN.farmerLossOnCorn : 0));
        burst(item.x + item.width / 2, item.y + item.height / 2, '#f2c94c', 8, 160, 2);
        events |= EVENT_PICKUP;
      }
    }

    for (const particle of state.particles) {
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
    }

    // A running turkey kicks up dust every few steps.
    if (turkey.grounded && Math.floor(state.time * 12) !== Math.floor((state.time - dt) * 12)) {
      const dust = freeParticle();
      if (dust !== null) {
        dust.active = true;
        dust.kind = 0;
        dust.x = turkey.x + 6;
        dust.y = FIELD.groundY - 2;
        dust.vx = -60 - random() * 60;
        dust.vy = -30 - random() * 40;
        dust.maxLife = 0.5;
        dust.life = 0.5;
        dust.size = 4 + random() * 4;
        dust.color = '#c98a3a';
      }
    }

    if (state.distance >= ESCAPE_METERS) {
      state.phase = 'escaped';
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step };
}
