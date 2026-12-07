import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CROUCH_EYE_HEIGHT,
  ROLL_MAX_DROP_HEIGHT,
  SLIDE_EYE_HEIGHT,
  STAND_EYE_HEIGHT,
  computeForwardRollPitch,
  computeForwardRollProgress,
  createInitialPlayerState,
  getGroundHeightBelow,
  getLedgeWorldAnchor,
  stepParkourPhysics,
} from './parkourPhysics';
import {
  CHECKPOINTS,
  CLIMB_FENCES,
  CLIMB_LADDERS,
  CLIMB_PIPES,
  LEDGE_SURFACES,
  WORLD_BOXES,
  WORLD_SLOPES,
  createEndlessCourseWindow,
  generateEndlessChunk,
} from './levelData';
import { HANG_ARM } from './worldBuilder';
import type { InputSnapshot, PlayerSimState } from './types';

function emptyInput(overrides: Partial<InputSnapshot> = {}): InputSnapshot {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jumpHeld: false,
    jumpJustPressed: false,
    grabHeld: false,
    grabJustPressed: false,
    vaultJustPressed: false,
    crouchHeld: false,
    crouchJustPressed: false,
    ...overrides,
  };
}

test('auto ledge grab is strictly disabled when falling past a grabbable ledge without pressing grab or re-pressing jump', () => {
  const mantleLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_mantle_1')!;
  const state = createInitialPlayerState(
    mantleLedge.cx,
    mantleLedge.topY - 1.35,
    mantleLedge.cz + 0.52,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.vy = -1.5;

  const events = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: false, grabJustPressed: false }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );

  assert.equal(events.grabbedLedge, false);
  assert.equal(state.moveState, 'airborne');
  assert.equal(state.activeLedgeId, null);
});

test('manual grab secures grip on ledge and releasing grab drops the player', () => {
  const mantleLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_mantle_1')!;
  const state = createInitialPlayerState(
    mantleLedge.cx,
    mantleLedge.topY - 1.35,
    mantleLedge.cz + 0.52,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;

  const grabEvents = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );

  assert.equal(grabEvents.grabbedLedge, true);
  assert.equal(state.moveState, 'hanging');
  assert.equal(state.activeLedgeId, mantleLedge.id);

  const releaseEvents = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: false }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );

  assert.equal(releaseEvents.releasedLedge, true);
  assert.equal(state.moveState, 'airborne');
  assert.equal(state.activeLedgeId, null);
});

test('unified jump-to-grab: initial jump never auto-grabs, pressing jump again in air grabs, and re-tapping kicks off', () => {
  const mantleLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_mantle_1')!;
  const state = createInitialPlayerState(
    mantleLedge.cx,
    mantleLedge.topY - 1.35,
    mantleLedge.cz + 0.52,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.airGrabArmed = false;

  // Still holding initial takeoff jump -> must NOT auto-grab
  const holdInitial = stepParkourPhysics(
    state,
    emptyInput({ jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(holdInitial.grabbedLedge, false);
  assert.equal(state.airGrabArmed, false);

  // Release jump mid-air -> arms air grab without grabbing yet
  const releaseAir = stepParkourPhysics(
    state,
    emptyInput({ jumpHeld: false }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(releaseAir.grabbedLedge, false);
  assert.equal(state.airGrabArmed, true);

  // Press & hold jump again in air -> grabs ledge!
  const airGrab = stepParkourPhysics(
    state,
    emptyInput({ jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(airGrab.grabbedLedge, true);
  assert.equal(state.moveState, 'hanging');
  assert.equal(state.grabbedViaJump, true);

  // Release jump briefly then tap again -> directional ledge-jump!
  stepParkourPhysics(
    state,
    emptyInput({ jumpHeld: false }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'hanging');

  const kick = stepParkourPhysics(
    state,
    emptyInput({ backward: true, jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(kick.ledgeJumped, true);
  assert.equal(state.moveState, 'airborne');
  assert.ok(state.vz > 5.0);

  // Re-grab via jump then release and wait past 0.24s grace -> drops cleanly
  state.x = mantleLedge.cx;
  state.y = mantleLedge.topY - 1.35;
  state.z = mantleLedge.cz + 0.52;
  state.vx = 0;
  state.vy = 0;
  state.vz = 0;
  state.regrabCooldown = 0;
  state.airGrabArmed = true;

  stepParkourPhysics(
    state,
    emptyInput({ jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'hanging');

  let released = false;
  for (let i = 0; i < 20; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ jumpHeld: false }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.releasedLedge) {
      released = true;
      break;
    }
  }
  assert.equal(released, true);
  assert.equal(state.moveState, 'airborne');
});

test('shimmying left and right moves along ledge tangent and clamps to ledge width', () => {
  const shimmyLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_shimmy_1')!;
  const state = createInitialPlayerState(
    shimmyLedge.cx,
    shimmyLedge.topY - 1.38,
    shimmyLedge.cz + 0.5,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;

  stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'hanging');
  const startU = state.ledgeU;

  for (let i = 0; i < 120; i++) {
    if (state.stamina < 25) state.stamina = 100;
    stepParkourPhysics(
      state,
      emptyInput({ grabHeld: true, right: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.ok(state.ledgeU > startU + 1.0, 'expected shimmy right to increase ledgeU at realistic hand-over-hand pace');

  for (let i = 0; i < 650; i++) {
    if (state.stamina < 25) state.stamina = 100;
    stepParkourPhysics(
      state,
      emptyInput({ grabHeld: true, left: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(state.ledgeU, -shimmyLedge.halfWidth);
});

test('stamina drains while hanging and forces drop when exhausted', () => {
  const shimmyLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_shimmy_1')!;
  const state = createInitialPlayerState(
    shimmyLedge.cx,
    shimmyLedge.topY - 1.38,
    shimmyLedge.cz + 0.5,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.stamina = 12;

  stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'hanging');

  let slipped = false;
  for (let i = 0; i < 120; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ grabHeld: true, right: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.slippedExhausted) {
      slipped = true;
      break;
    }
  }

  assert.equal(slipped, true);
  assert.equal(state.stamina, 0);
  assert.equal(state.moveState, 'airborne');
  assert.ok(state.regrabCooldown > 0);
});

test('tapping jump while hanging launches player in chosen direction away from wall', () => {
  const shimmyLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_shimmy_1')!;
  const state = createInitialPlayerState(
    shimmyLedge.cx + 2.0,
    shimmyLedge.topY - 1.38,
    shimmyLedge.cz + 0.5,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;

  stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'hanging');

  const jumpEv = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, backward: true, jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );

  assert.equal(jumpEv.ledgeJumped, true);
  assert.equal(state.moveState, 'airborne');
  assert.ok(state.vz > 5.0, 'expected strong +Z kick-off velocity');
  assert.ok(state.vy > 6.0, 'expected upward leap velocity');
});

test('manual vaulting crosses vaultable barrier, never auto-vaults, and preserves lateral offset', () => {
  const state = createInitialPlayerState(-2.1, 0.0, -0.5, 0);

  stepParkourPhysics(
    state,
    emptyInput({ forward: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'grounded');
  assert.equal(state.nearVaultableBoxId, 'vault_1');

  const vaultEv = stepParkourPhysics(
    state,
    emptyInput({ forward: true, vaultJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(vaultEv.vaulted, true);
  assert.equal(state.moveState, 'vaulting');

  for (let i = 0; i < 40; i++) {
    stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.ok(state.z < -2.0, 'expected player to clear vault_1 on -Z side');
  assert.ok(state.x < -1.5, 'expected lateral position to stay near -2.1 instead of snapping to center');
});

test('landing from a high fall produces proportional camera dip, trauma shake, and motion blur impulse', () => {
  const state = createInitialPlayerState(0, 5.0, 5.0, 0);
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.vy = -12.0;
  state.peakFallSpeed = 12.0;

  let impact = 0;
  for (let i = 0; i < 60; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.landedImpact > 0) {
      impact = ev.landedImpact;
      break;
    }
  }

  assert.ok(impact > 0.35, 'expected significant landing impact');
  assert.ok(state.shakeTrauma > 0.2, 'expected dynamic screen shake trauma');
  assert.ok(state.motionBlurImpulse > 0.2, 'expected motion blur impact impulse');
  assert.ok(state.landingDipVel < -1.0, 'expected downward camera compression');
});

test('mobile analog joystick drives walk vs sprint and ledge shimmying cleanly', () => {
  const walkState = createInitialPlayerState(0, 0.0, 7.0, 0);
  for (let i = 0; i < 30; i++) {
    stepParkourPhysics(
      walkState,
      emptyInput({ analogX: 0, analogY: 0.48 }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(walkState.isSprinting, false);
  const walkSpeed = Math.hypot(walkState.vx, walkState.vz);
  assert.ok(walkSpeed > 1.5 && walkSpeed < 4.5, 'expected calm walk speed inside inner stick ring');

  const sprintState = createInitialPlayerState(0, 0.0, 7.0, 0);
  for (let i = 0; i < 45; i++) {
    stepParkourPhysics(
      sprintState,
      emptyInput({ analogX: 0, analogY: 0.94 }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(sprintState.isSprinting, true);
  const sprSpd = Math.hypot(sprintState.vx, sprintState.vz);
  assert.ok(sprSpd > 5.2 && sprSpd < 6.8, 'expected realistic human sprint speed on outer stick ring');
});

test('stealth crouch lowers eye height and enforces headroom under low beams', () => {
  // Position in front of crouch_beam_top (x=-13.0, z=-4.0, clearance 1.22m)
  const state = createInitialPlayerState(-13.0, 0.0, -1.8, 0);

  stepParkourPhysics(
    state,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'crouching');

  for (let i = 0; i < 65; i++) {
    stepParkourPhysics(
      state,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.ok(state.z < -3.3 && state.z > -4.7, 'expected player to be underneath crouch_beam_top');
  assert.ok(state.eyeHeight < STAND_EYE_HEIGHT - 0.4, 'expected lowered crouch eye height');
  assert.ok(state.eyeHeight <= CROUCH_EYE_HEIGHT + 0.15);

  stepParkourPhysics(
    state,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.moveState, 'crouching');
});

test('slide requires sprint speed, cannot be spammed, and accelerates downhill vs decelerating flat', () => {
  const slowState = createInitialPlayerState(0, 0.0, 7.0, 0);
  const slowEv = stepParkourPhysics(
    slowState,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(slowEv.startedSlide, false);
  assert.equal(slowState.moveState, 'crouching');

  // Sprint across open arena floor -> trigger flat slide -> cannot spam immediately
  const flatState = createInitialPlayerState(4.5, 0.0, 7.0, 0);
  for (let i = 0; i < 45; i++) {
    stepParkourPhysics(
      flatState,
      emptyInput({ forward: true, sprint: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  const slideEv = stepParkourPhysics(
    flatState,
    emptyInput({ forward: true, sprint: true, crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(slideEv.startedSlide, true);
  assert.equal(flatState.moveState, 'sliding');

  for (let i = 0; i < 50; i++) {
    stepParkourPhysics(
      flatState,
      emptyInput({ forward: true, sprint: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.notEqual(flatState.moveState, 'sliding', 'expected flat slide to end after short duration');
  assert.ok(flatState.eyeHeight > SLIDE_EYE_HEIGHT);

  const spamEv = stepParkourPhysics(
    flatState,
    emptyInput({ forward: true, sprint: true, crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(spamEv.startedSlide, false);

  // Downhill slide on ramp_down_1 (x=-13, z=-29.5 -> -17.5 descending toward +Z)
  const downhillState = createInitialPlayerState(-13.0, 3.2, -30.0, Math.PI);
  downhillState.vx = 0;
  downhillState.vz = 6.1;
  downhillState.sprintBlend = 1;
  const downEv = stepParkourPhysics(
    downhillState,
    emptyInput({ forward: true, sprint: true, crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(downEv.startedSlide, true);
  for (let i = 0; i < 40; i++) {
    stepParkourPhysics(
      downhillState,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(downhillState.moveState, 'sliding', 'expected downhill slide to sustain while descending chute');
  assert.ok(downhillState.slideSpeed > 8.2, 'expected downhill gravity to boost slide speed');
});

test('pressing Jump while facing a vaultable barrier triggers vault directly on the jump button', () => {
  const state = createInitialPlayerState(-2.1, 0.0, -0.5, 0);

  stepParkourPhysics(
    state,
    emptyInput({ forward: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.nearVaultableBoxId, 'vault_1');

  const vaultEv = stepParkourPhysics(
    state,
    emptyInput({ forward: true, jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(vaultEv.vaulted, true);
  assert.equal(state.moveState, 'vaulting');
});

test('exhausting stamina splats player flat on floor and tapping Jump gets back up', () => {
  const state = createInitialPlayerState(4.5, 0.0, 7.0, 0);
  state.stamina = 1.5;

  let splatted = false;
  for (let i = 0; i < 40; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ forward: true, sprint: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.collapsedSplat) {
      splatted = true;
      break;
    }
  }
  assert.equal(splatted, true);
  assert.equal(state.moveState, 'collapsed');

  // Trying to walk forward while collapsed must keep player down on the floor
  for (let i = 0; i < 18; i++) {
    stepParkourPhysics(
      state,
      emptyInput({ forward: true, sprint: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(state.moveState, 'collapsed');
  assert.ok(state.eyeHeight < 0.45, 'expected collapsed floor eye height');

  // Tapping Jump after brief splat stun initiates getting_up and returns to grounded
  const getUpEv = stepParkourPhysics(
    state,
    emptyInput({ jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(getUpEv.gotUp, true);
  assert.equal(state.moveState, 'getting_up');

  for (let i = 0; i < 45; i++) {
    stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(state.moveState, 'grounded');
  assert.ok(state.stamina >= 35, 'expected recovery stamina after getting up');
});

test('idleTime accumulates while standing still and resets when moving', () => {
  const state = createInitialPlayerState(0, 0.0, 7.0, 0);
  for (let i = 0; i < 60; i++) {
    stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.ok(state.idleTime > 0.9, 'expected idleTime to accumulate when standing still');

  stepParkourPhysics(
    state,
    emptyInput({ forward: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
  );
  assert.equal(state.idleTime, 0);
});

test('timed Air-Roll cushions a 2.4m drop into rolling recovery instead of collapsing', () => {
  const state = createInitialPlayerState(0, 2.4, 7.0, 0);
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.fallPeakY = 2.4;
  state.vy = -6.5;

  let startedRoll = false;
  for (let i = 0; i < 45; i++) {
    const nearGround = state.y < 0.7;
    const ev = stepParkourPhysics(
      state,
      emptyInput({
        forward: true,
        rollJustPressed: nearGround && i === 12,
        crouchJustPressed: nearGround && !startedRoll,
      }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.startedRoll) {
      startedRoll = true;
      break;
    }
  }

  assert.equal(startedRoll, true);
  assert.equal(state.moveState, 'rolling');

  for (let i = 0; i < 45; i++) {
    stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
  }
  assert.equal(state.moveState, 'grounded');
});

test('unrolled fall >= 3.1m triggers fatal dead_splat landing state', () => {
  const state = createInitialPlayerState(0, 3.6, 7.0, 0);
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.fallPeakY = 3.6;
  state.vy = -10.0;

  let deadSplat = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.deadSplat) {
      deadSplat = true;
      break;
    }
  }

  assert.equal(deadSplat, true);
  assert.equal(state.moveState, 'dead_splat');
});

test('getLedgeWorldAnchor aligns player along ledge tangent & normal cleanly', () => {
  const shimmy = LEDGE_SURFACES.find((l) => l.id === 'ledge_shimmy_1')!;
  const center = getLedgeWorldAnchor(shimmy, 0);
  const rightEdge = getLedgeWorldAnchor(shimmy, shimmy.halfWidth + 2);
  assert.ok(Math.abs(center.y - (shimmy.topY - 0.04)) < 1e-6);
  assert.ok(rightEdge.x > center.x);
});

test('world level data includes 4 slopes and deterministic Endless course chunks', () => {
  assert.equal(WORLD_SLOPES.length, 4);

  const a = generateEndlessChunk(3);
  const b = generateEndlessChunk(3);
  assert.deepEqual(a, b);
  assert.ok(a.blocks.length > 0);

  const win = createEndlessCourseWindow(4, 2, 4);
  assert.equal(win.chunks.length, 7);
  assert.equal(win.chunks[0].index, 2);
  assert.equal(win.chunks[win.chunks.length - 1].index, 8);
});

test('roll window allows exactly 4.5m cushioned roll, rejects >4.5m falls into fatal splat, and getGroundHeightBelow detects +15m platform vs street', () => {
  assert.equal(ROLL_MAX_DROP_HEIGHT, 4.5);
  assert.equal(CHECKPOINTS[0].y, 15.0);

  // Over +15m drop platform vs open street directly south
  const deckY = getGroundHeightBelow(2.65, 16.0, 12.5, WORLD_BOXES, WORLD_SLOPES);
  const streetY = getGroundHeightBelow(2.65, 16.0, 6.0, WORLD_BOXES, WORLD_SLOPES);
  assert.equal(deckY, 15.0);
  assert.equal(streetY, 0);

  // 4.5m drop with buffered roll input -> cushioned roll
  const safeRoll = createInitialPlayerState(0, 4.5, 7.0, 0);
  safeRoll.moveState = 'airborne';
  safeRoll.isGrounded = false;
  safeRoll.fallPeakY = 4.5;
  safeRoll.vy = -8.5;
  let rolledAtMax = false;
  for (let i = 0; i < 60; i++) {
    const nearGround = safeRoll.y < 0.7;
    const ev = stepParkourPhysics(
      safeRoll,
      emptyInput({ forward: true, rollJustPressed: nearGround && !rolledAtMax }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.startedRoll) {
      rolledAtMax = true;
      break;
    }
  }
  assert.equal(rolledAtMax, true);

  // 6.0m drop even with roll pressed -> fatal dead_splat (exceeds 4.5m ceiling)
  const fatalDrop = createInitialPlayerState(0, 6.0, 7.0, 0);
  fatalDrop.moveState = 'airborne';
  fatalDrop.isGrounded = false;
  fatalDrop.fallPeakY = 6.0;
  fatalDrop.vy = -11.0;
  let dead = false;
  for (let i = 0; i < 60; i++) {
    const nearGround = fatalDrop.y < 0.8;
    const ev = stepParkourPhysics(
      fatalDrop,
      emptyInput({ forward: true, rollJustPressed: nearGround }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.deadSplat) {
      dead = true;
      break;
    }
  }
  assert.equal(dead, true);
  assert.equal(fatalDrop.moveState, 'dead_splat');
});

test('breakfall roll progresses 0->1 and pitches camera forward (negative X), never backwards', () => {
  const state: PlayerSimState = createInitialPlayerState(0, 2.5, 7.0, 0);
  state.moveState = 'airborne';
  state.isGrounded = false;
  state.fallPeakY = 2.5;
  state.vy = -7.0;

  let rollingStarted = false;
  const pitches: number[] = [];
  for (let i = 0; i < 90; i++) {
    const nearGround = state.y < 0.7 && !rollingStarted;
    const ev = stepParkourPhysics(
      state,
      emptyInput({ forward: true, rollJustPressed: nearGround }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
    );
    if (ev.startedRoll) rollingStarted = true;
    if ((state.moveState as string) === 'rolling') {
      const p = computeForwardRollProgress(state.rollTimer, state.rollDuration);
      pitches.push(computeForwardRollPitch(p));
    }
  }

  assert.equal(rollingStarted, true);
  assert.ok(pitches.length >= 10, 'expected multiple frames inside rolling state');
  assert.ok(pitches[0] <= 0 && pitches[0] > -0.35, 'roll should start at 0 before pitching downward');
  assert.ok(pitches[1] < 0, 'roll should pitch strictly negative (forward) on first physics step');
  for (let i = 1; i < pitches.length; i++) {
    assert.ok(
      pitches[i] <= pitches[i - 1],
      `expected monotonic negative pitch for forward roll, got ${pitches[i - 1]} -> ${pitches[i]}`,
    );
  }
  assert.ok(pitches[pitches.length - 1] < -Math.PI * 1.6, 'roll should complete forward 360 rotation');
});

const CLIMBS = {
  pipes: CLIMB_PIPES,
  ladders: CLIMB_LADDERS,
  fences: CLIMB_FENCES,
};

test('climbable electric utility pole grabs, climbs with 0.5s reach cadence, jumps off, and obeys drop rules on crouch-slide', () => {
  const pole = CLIMB_PIPES.find((p) => p.id === 'pole_street_e')!;
  // Stand just south of pole facing north (-Z) toward pole
  const state = createInitialPlayerState(pole.x, 0, pole.z + 0.72, 0);

  const grabEv = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(grabEv.grabbedPipeKind, 'utility_pole');
  assert.equal(state.moveState, 'pipeClimbing');
  assert.equal(state.activeClimbId, pole.id);

  // Climb up for ~1.1s (should trigger 2 reach steps at ~0.5s cadence and rise ~0.72m/s)
  let reachSteps = 0;
  for (let i = 0; i < 66; i++) {
    if (state.stamina < 30) state.stamina = 100;
    const ev = stepParkourPhysics(
      state,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    if (ev.pipeReachStepKind === 'utility_pole') reachSteps++;
  }
  assert.ok(reachSteps >= 2, `expected >=2 hand-over-hand reach steps in 1.1s, got ${reachSteps}`);
  assert.ok(state.y > 0.65 && state.y < 1.0, `expected climb speed ~0.72 m/s, got y=${state.y}`);

  // High slide without braking or rolling (>= 3.1m) triggers fatal dead_splat at bottom
  state.y = 4.2;
  let slideFatal = false;
  for (let i = 0; i < 90; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ crouchHeld: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    if (ev.deadSplat) {
      slideFatal = true;
      break;
    }
  }
  assert.equal(slideFatal, true);
  assert.equal(state.moveState, 'dead_splat');

  // Re-test leap backward off pole
  const jumpState = createInitialPlayerState(pole.x, 0, pole.z + 0.72, 0);
  stepParkourPhysics(
    jumpState,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  const leapEv = stepParkourPhysics(
    jumpState,
    emptyInput({ jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(leapEv.ledgeJumped, true);
  assert.equal(jumpState.moveState, 'airborne');
  assert.ok(jumpState.vz > 4.0 && jumpState.vy > 5.0);
});

test('wall drainpipe climbs to roof height and mantles cleanly onto wall_mantle', () => {
  const pipe = CLIMB_PIPES.find((p) => p.id === 'pipe_mantle_wall')!;
  // Stand west (-X) of pipe facing +X (-PI/2 yaw)
  const state = createInitialPlayerState(pipe.x - 0.62, 0, pipe.z, -Math.PI / 2);

  const grabEv = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(grabEv.grabbedPipeKind, 'pipe');
  assert.equal(state.moveState, 'pipeClimbing');

  let mantled = false;
  for (let i = 0; i < 180; i++) {
    if (state.stamina < 30) state.stamina = 100;
    const ev = stepParkourPhysics(
      state,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    if (ev.mantled) {
      mantled = true;
      break;
    }
  }
  assert.equal(mantled, true);
  assert.equal(state.moveState, 'mantling');

  for (let i = 0; i < 40; i++) {
    stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
  }
  assert.ok(state.y >= 2.6, 'expected player to mantle onto wall_mantle roof from drainpipe');
});

test('ladder supports bottom climb-up, roof mantle, top step-backward entry, and crouch rail slide', () => {
  const ladder = CLIMB_LADDERS.find((l) => l.id === 'ladder_wall_mantle')!;
  // Bottom entry facing -Z
  const state = createInitialPlayerState(ladder.cx, 0, ladder.cz + 0.68, 0);
  const grabEv = stepParkourPhysics(
    state,
    emptyInput({ forward: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(grabEv.grabbedLadder, true);
  assert.equal(state.moveState, 'ladderClimbing');

  // Climb all the way to roof top
  let mantled = false;
  for (let i = 0; i < 160; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    if (ev.mantled) {
      mantled = true;
      break;
    }
  }
  assert.equal(mantled, true);
  for (let i = 0; i < 40; i++) {
    stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
  }
  assert.ok(state.y >= 2.65, 'expected player grounded on roof top after ladder mantle');

  // Step backward off roof edge onto top of ladder
  state.x = ladder.cx;
  state.y = ladder.topY;
  state.z = ladder.cz - 0.35;
  state.isGrounded = true;
  state.regrabCooldown = 0;
  const topMountEv = stepParkourPhysics(
    state,
    emptyInput({ backward: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(topMountEv.grabbedLadder, true);
  assert.equal(state.moveState, 'ladderClimbing');

  // Hold crouch to slide fast on outer rails (with roll buffer at bottom)
  let slidDist = 0;
  for (let i = 0; i < 10; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ crouchHeld: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    slidDist += ev.ladderSlideDist;
  }
  assert.equal(state.moveState, 'ladderSliding');
  for (let i = 0; i < 20; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput({ crouchHeld: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    slidDist += ev.ladderSlideDist;
  }
  assert.ok(slidDist > 1.4, `expected fast ladder rail slide (~5.6 m/s), slid=${slidDist}`);
  assert.equal(state.y, 0);
});

test('chain-link fence blocks walking through, climbs 2D, and swings legs over top rail onto opposite side', () => {
  const fence = CLIMB_FENCES.find((f) => f.id === 'fence_courtyard_w')!;
  // Solid barrier stops walking through without climbing
  const walkState = createInitialPlayerState(fence.cx, 0, fence.cz + 0.72, 0);
  for (let i = 0; i < 40; i++) {
    stepParkourPhysics(
      walkState,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
  }
  assert.ok(walkState.z > fence.cz + 0.25, 'expected solid chain-link fence barrier to stop player');

  // Grab fence, shimmy right, climb to top, and swing legs over opposite side
  const climbState = createInitialPlayerState(fence.cx, 0, fence.cz + 0.65, 0);
  const grabEv = stepParkourPhysics(
    climbState,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(grabEv.grabbedFence, true);
  assert.equal(climbState.moveState, 'fenceClimbing');

  const startU = climbState.climbU;
  for (let i = 0; i < 30; i++) {
    stepParkourPhysics(
      climbState,
      emptyInput({ right: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
  }
  assert.ok(climbState.climbU > startU + 0.2, 'expected sideways fence climbing');

  let swungOver = false;
  for (let i = 0; i < 160; i++) {
    if (climbState.stamina < 30) climbState.stamina = 100;
    const ev = stepParkourPhysics(
      climbState,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    if (ev.fenceSwingOver) {
      swungOver = true;
      break;
    }
  }
  assert.equal(swungOver, true);
  assert.equal(climbState.moveState, 'fenceSwingOver');

  for (let i = 0; i < 45; i++) {
    stepParkourPhysics(
      climbState,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
  }
  assert.ok(climbState.z < fence.cz - 0.3, 'expected player to land cleanly on opposite side of fence');
});

test('stand/crouch toggle cleanly returns to grounded even if crouchHeld accompanies crouchJustPressed, and collapsed accepts Stand input', () => {
  const state = createInitialPlayerState(0, 0, 7.0, 0);

  // Tap crouch -> enters crouching stealth
  stepParkourPhysics(
    state,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(state.moveState, 'crouching');
  assert.equal(state.crouchToggled, true);
  assert.equal(state.isStealth, true);
  assert.ok(state.stealthNoise <= 0.06);
  assert.ok(state.stealthVisibility < 0.5);

  // Tap Stand button (even with crouchHeld: true on the same frame!) -> MUST return to grounded
  stepParkourPhysics(
    state,
    emptyInput({ crouchJustPressed: true, crouchHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(state.crouchToggled, false);
  assert.equal(state.moveState, 'grounded');
  assert.equal(state.isStealth, false);

  // Collapsed state allows standing up via Stand button (crouchJustPressed)
  state.moveState = 'collapsed';
  state.collapseTimer = 0.5;
  stepParkourPhysics(
    state,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(state.moveState, 'getting_up');
});

test('stealth noise scales cleanly: stationary kneel < stealth crouch-walk < upright walk < sprint', () => {
  const crouchIdle = createInitialPlayerState(0, 0, 7.0, 0);
  stepParkourPhysics(
    crouchIdle,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );

  const crouchWalk = createInitialPlayerState(0, 0, 7.0, 0);
  stepParkourPhysics(
    crouchWalk,
    emptyInput({ crouchJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  for (let i = 0; i < 30; i++) {
    stepParkourPhysics(
      crouchWalk,
      emptyInput({ forward: true }),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
  }

  const walk = createInitialPlayerState(0, 0, 7.0, 0);
  const sprint = createInitialPlayerState(0, 0, 7.0, 0);
  for (let i = 0; i < 35; i++) {
    stepParkourPhysics(walk, emptyInput({ forward: true }), 1 / 60, WORLD_BOXES, LEDGE_SURFACES, WORLD_SLOPES, CLIMBS);
    stepParkourPhysics(sprint, emptyInput({ forward: true, sprint: true }), 1 / 60, WORLD_BOXES, LEDGE_SURFACES, WORLD_SLOPES, CLIMBS);
  }

  assert.ok(crouchIdle.stealthNoise < crouchWalk.stealthNoise);
  assert.ok(crouchWalk.stealthNoise < walk.stealthNoise);
  assert.ok(walk.stealthNoise < sprint.stealthNoise);
  assert.ok(crouchWalk.stealthVisibility < walk.stealthVisibility);
});

test('straight-arm hang IK keeps elbow bend <= 25 deg, triggers -0.44 pitch snap, 0.68s mantle, and 0.38 ledge-jump roll', () => {
  assert.ok(HANG_ARM.el <= (25 * Math.PI) / 180, `expected HANG_ARM.el <= 25 deg, got ${HANG_ARM.el} rad`);

  const mantleLedge = LEDGE_SURFACES.find((l) => l.id === 'ledge_mantle_1')!;
  const state = createInitialPlayerState(
    mantleLedge.cx,
    mantleLedge.topY - 1.35,
    mantleLedge.cz + 0.52,
    0,
  );
  state.moveState = 'airborne';
  state.isGrounded = false;

  const grabEv = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(grabEv.grabbedLedge, true);
  assert.ok(state.cameraPitchImpulse <= -0.38, `expected upward cameraPitchImpulse (~ -0.44), got ${state.cameraPitchImpulse}`);

  const mantleEv = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, forward: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(mantleEv.mantled, true);
  assert.equal(state.transitionDuration, 0.68);

  // Also test directional ledge jump roll impulse (~0.38 rad)
  const jumpState = createInitialPlayerState(
    mantleLedge.cx,
    mantleLedge.topY - 1.35,
    mantleLedge.cz + 0.52,
    0,
  );
  jumpState.moveState = 'airborne';
  jumpState.isGrounded = false;
  stepParkourPhysics(
    jumpState,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  const kickEv = stepParkourPhysics(
    jumpState,
    emptyInput({ grabHeld: true, backward: true, jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(kickEv.ledgeJumped, true);
  assert.ok(Math.abs(jumpState.cameraRoll) >= 0.34, `expected ~0.38 rad ledge jump roll, got ${jumpState.cameraRoll}`);
});

test('electrified fence fence_courtyard_e triggers periodic shock DoT and extra stamina drain, stopping cleanly on leap off', () => {
  const safeFence = CLIMB_FENCES.find((f) => f.id === 'fence_courtyard_w')!;
  const hotFence = CLIMB_FENCES.find((f) => f.id === 'fence_courtyard_e')!;
  assert.equal(Boolean(safeFence.isElectrified), false);
  assert.equal(hotFence.isElectrified, true);

  // Stand on the +nx side (x = hotFence.cx + 0.62) facing -X (yaw = +PI/2)
  const state = createInitialPlayerState(hotFence.cx + 0.62, 0, hotFence.cz, Math.PI / 2);
  const grabEv = stepParkourPhysics(
    state,
    emptyInput({ grabHeld: true, grabJustPressed: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(grabEv.grabbedFence, true);
  assert.equal(state.moveState, 'fenceClimbing');
  assert.equal(state.onElectrifiedFence, true);

  let shocks = 0;
  let totalDamage = 0;
  for (let i = 0; i < 45; i++) {
    const ev = stepParkourPhysics(
      state,
      emptyInput(),
      1 / 60,
      WORLD_BOXES,
      LEDGE_SURFACES,
      WORLD_SLOPES,
      CLIMBS,
    );
    if (ev.electricShock) {
      shocks++;
      totalDamage += ev.shockDamage;
    }
  }
  assert.ok(shocks >= 2, `expected >=2 electric shock pulses over 0.75s, got ${shocks}`);
  assert.ok(totalDamage >= 1.0, `expected >=1.0 accumulated shock damage, got ${totalDamage}`);
  assert.ok(state.stamina < 65, `expected rapid shock stamina drain, got stamina=${state.stamina}`);

  // Leap off fence -> shock stops immediately
  const leapEv = stepParkourPhysics(
    state,
    emptyInput({ jumpJustPressed: true, jumpHeld: true }),
    1 / 60,
    WORLD_BOXES,
    LEDGE_SURFACES,
    WORLD_SLOPES,
    CLIMBS,
  );
  assert.equal(leapEv.ledgeJumped, true);
  assert.equal(state.moveState, 'airborne');
  assert.equal(state.onElectrifiedFence, false);
  assert.equal(leapEv.electricShock, false);
});




