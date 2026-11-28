// The screenshot scenes behind ?shot=title|play|chase|escape. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the hurdle ahead, slide under a knife the farmer throws, hop for a
// high cob when the way is clear), so the frame is what a real run looks like and the
// same seed always gives the same frame. After the run, the scene is dressed with real
// game objects — an oven here, a thrown knife there — placed at fixed spots so every
// screenshot shows the turkey, the farmer, the oven and a knife at once.

import { FIELD, OBSTACLE, PICKUP, STEP, PX_PER_METER, RUN } from './config.js';
import {
  KIND_BALE,
  KIND_FENCE,
  KIND_KNIFE_FALLING,
  KIND_KNIFE_STUCK,
  KIND_KNIFE_THROWN,
  KIND_OVEN,
  PICK_CORN,
  PICK_PIE,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 24;
const CHASE_SECONDS = 12;
const ESCAPE_LEAD_SECONDS = 25;
const MAX_ESCAPE_SECONDS = 600;

/** How far ahead, in pixels, the autopilot reacts to a hurdle: late enough that one
 * jump still carries the turkey past the obstacle, early enough to clear the oven. */
const JUMP_RANGE = 85;
const SLIDE_RANGE = 330;

/** The nearest hurdle ahead of the turkey, or null when the road is clear. */
function nextHurdle(state) {
  let nearest = null;
  for (const item of state.obstacles) {
    if (!item.active) continue;
    if (item.kind === KIND_KNIFE_THROWN || item.kind === KIND_KNIFE_FALLING) continue;
    if (item.x + item.width < state.turkey.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/** A thrown knife heading for the turkey's chest, or null. */
function incomingKnife(state) {
  for (const item of state.obstacles) {
    if (!item.active || item.kind !== KIND_KNIFE_THROWN) continue;
    if (item.x > state.turkey.x - 40 && item.x < state.turkey.x + SLIDE_RANGE) return item;
  }
  return null;
}

/** A high pickup worth hopping for, when nothing is in the way. */
function highPickupAhead(state) {
  for (const item of state.pickups) {
    if (!item.active) continue;
    if (item.y > FIELD.groundY - 130) continue;
    const ahead = item.x - state.turkey.x;
    if (ahead > 40 && ahead < 130 && nextHurdle(state) === null) return item;
  }
  return null;
}

function autopilot(state) {
  const turkey = state.turkey;
  const hurdle = nextHurdle(state);
  const knife = incomingKnife(state);
  // A hurdle ahead: jump for it from the ground. In the air, spend the second
  // jump only while coming down onto the hurdle — never on the way up, or the
  // next hurdle finds the turkey with no jump left.
  if (hurdle !== null && hurdle.x - (turkey.x + 64) < JUMP_RANGE) {
    if (turkey.grounded) return { jump: true, slide: false };
    if (turkey.jumpsUsed < 2 && turkey.vy > 0) return { jump: true, slide: false };
    // Last-ditch save: a hurdle about to touch the turkey gets the second jump
    // whatever the turkey is doing.
    if (turkey.jumpsUsed < 2 && hurdle.x - (turkey.x + 64) < 45) return { jump: true, slide: false };
  }
  // A knife at chest height: slide under it on the ground, hop over it in the air.
  if (knife !== null) {
    if (turkey.grounded) return { jump: false, slide: true };
    if (turkey.jumpsUsed < 2 && turkey.vy > 0) return { jump: true, slide: false };
  }
  // Hop for a high cob only when the road ahead is clear: never waste the jump
  // (or the turkey's landing) on a pickup with a hurdle coming.
  if (turkey.grounded && highPickupAhead(state) !== null) {
    if (hurdle === null || hurdle.x - (turkey.x + 64) > 500) return { jump: true, slide: false };
  }
  return { jump: false, slide: false };
}

/** Switch on one pooled obstacle and put it at a fixed spot, as the game itself would. */
function placeObstacle(state, kind, x) {
  for (const item of state.obstacles) {
    if (item.active) continue;
    item.active = true;
    item.kind = kind;
    item.hit = false;
    item.stuck = false;
    item.vy = 0;
    item.x = x;
    if (kind === KIND_FENCE) {
      item.width = OBSTACLE.fence.width;
      item.height = OBSTACLE.fence.height;
    } else if (kind === KIND_BALE) {
      item.width = OBSTACLE.bale.width;
      item.height = OBSTACLE.bale.height;
    } else if (kind === KIND_OVEN) {
      item.width = OBSTACLE.oven.width;
      item.height = OBSTACLE.oven.height;
    } else if (kind === KIND_KNIFE_STUCK) {
      item.width = OBSTACLE.knifeGround.width;
      item.height = OBSTACLE.knifeGround.height;
      item.stuck = true;
    } else if (kind === KIND_KNIFE_THROWN) {
      item.width = OBSTACLE.knifeThrow.width;
      item.height = OBSTACLE.knifeThrow.height;
      item.y = FIELD.groundY - OBSTACLE.knifeThrow.heightAboveGround;
      return;
    } else if (kind === KIND_KNIFE_FALLING) {
      item.width = OBSTACLE.knifeFall.width;
      item.height = OBSTACLE.knifeFall.height;
      item.y = 120;
      item.vy = OBSTACLE.knifeFall.fallSpeed;
      return;
    }
    item.y = FIELD.groundY - item.height;
    return;
  }
}

/** Switch on one pooled pickup and put it at a fixed spot. */
function placePickup(state, kind, x, heightAboveGround) {
  for (const item of state.pickups) {
    if (item.active) continue;
    const size = kind === PICK_CORN ? PICKUP.corn.size : PICKUP.pie.size;
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.width = size;
    item.height = size;
    item.y = FIELD.groundY - heightAboveGround - size;
    item.bob = 0;
    return;
  }
}

function runFor(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state), true) !== 0 && world.state.phase !== 'run') break;
  }
}

/**
 * Set `world` to the named scene (title, play, chase or escape; any other name is title)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'escape') {
    runFor(world, ESCAPE_LEAD_SECONDS);
    if (world.state.phase === 'run') {
      // Fast-forward to the last stretch, then let the autopilot finish the escape.
      world.state.scroll = 998 * PX_PER_METER;
      world.state.distance = 998;
      world.state.nextSpawnAt = 99999;
      world.state.farmerGap = RUN.farmerGapStart;
      for (let index = 0; index < MAX_ESCAPE_SECONDS / STEP; index += 1) {
        if (world.step(STEP, autopilot(world.state), true) !== 0 && world.state.phase !== 'run') break;
        if (world.state.phase !== 'run') break;
      }
    }
    world.state.turkey.invulnerable = 0;
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  if (name === 'play') {
    runFor(world, PLAY_SECONDS);
    if (world.state.phase === 'run') {
      // Dress the frame after the run: the farmer close behind, an oven and a
      // knife in view. (Set after the run: a small gap during it would end the
      // run on the first stumble.)
      world.state.farmerGap = 16;
      world.state.turkey.invulnerable = 0;
      placeObstacle(world.state, KIND_OVEN, 990);
      placeObstacle(world.state, KIND_KNIFE_THROWN, 640);
      placePickup(world.state, PICK_CORN, 560, PICKUP.lowY);
      placePickup(world.state, PICK_CORN, 604, PICKUP.lowY);
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'chase') {
    runFor(world, CHASE_SECONDS);
    if (world.state.phase === 'run') {
      world.state.lives = 1;
      world.state.farmerGap = 4.5;
      world.state.turkey.invulnerable = 0;
      placeObstacle(world.state, KIND_OVEN, 1020);
      placeObstacle(world.state, KIND_KNIFE_THROWN, 620);
      placeObstacle(world.state, KIND_KNIFE_FALLING, 820);
      placePickup(world.state, PICK_PIE, 760, PICKUP.highY);
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  // Title: a live run behind the title panel, farmer in sight, oven and knife in frame.
  runFor(world, TITLE_SECONDS);
  if (world.state.phase === 'run') {
    world.state.farmerGap = 9;
    world.state.turkey.invulnerable = 0;
    placeObstacle(world.state, KIND_OVEN, 980);
    placeObstacle(world.state, KIND_KNIFE_THROWN, 660);
    placeObstacle(world.state, KIND_BALE, 1120);
    placePickup(world.state, PICK_CORN, 560, PICKUP.lowY);
    placePickup(world.state, PICK_CORN, 604, PICKUP.lowY);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
