import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARACTER_CLIP_NAMES,
  mapMovementStateToClip,
  STANDARD_BONE_NAMES,
} from './characterClips';
import { ELIAS_60_BONE_NAMES } from './eliasModel';
import {
  buildHumanoidSkinnedRig,
  HumanoidAnimationController,
} from './humanoidRig';

test('buildHumanoidSkinnedRig constructs 60-bone PS2 Elias rig with standard semantic adapters & hand sockets', () => {
  const rig = buildHumanoidSkinnedRig({ variant: 'elias', firstPerson: true });

  assert.equal(rig.skinnedMesh.isSkinnedMesh, true);
  assert.equal(rig.isElias60, true);
  assert.ok(
    rig.triangleCount >= 1500 && rig.triangleCount <= 3500,
    `expected 1500..3500 triangles per character, got ${rig.triangleCount}`,
  );
  assert.equal(rig.skeleton.bones.length, ELIAS_60_BONE_NAMES.length);
  for (const boneName of STANDARD_BONE_NAMES) {
    assert.ok(rig.bones[boneName], `missing semantic adapter bone ${boneName}`);
  }
  for (const boneName of ELIAS_60_BONE_NAMES) {
    assert.ok(rig.bones60?.[boneName], `missing 60-bone entry ${boneName}`);
  }

  // Palm item sockets parented cleanly onto leftHand / rightHand bones (hand_l / hand_r)
  assert.equal(rig.leftHandSocket.parent, rig.bones.leftHand);
  assert.equal(rig.rightHandSocket.parent, rig.bones.rightHand);
  assert.equal(rig.headSocket.parent, rig.bones.head);

  // First-person mode collapses neck/head while keeping torso/limbs full scale
  assert.ok(rig.bones.neck.scale.x < 0.01);
  assert.equal(rig.bones.chest.scale.x, 1);

  rig.dispose();
});

test('buildHumanoidSkinnedRig constructs 21-bone PS2 SkinnedMesh for escort & binds all 21 clips', () => {
  const rig = buildHumanoidSkinnedRig({ variant: 'escort', firstPerson: false });
  assert.equal(rig.skeleton.bones.length, STANDARD_BONE_NAMES.length);
  for (const boneName of STANDARD_BONE_NAMES) {
    assert.ok(rig.bones[boneName], `missing bone ${boneName}`);
    assert.equal(rig.bones[boneName].name, boneName);
  }

  const ctrl = new HumanoidAnimationController(rig);

  for (const clipName of CHARACTER_CLIP_NAMES) {
    assert.ok(ctrl.clips[clipName], `missing clip ${clipName}`);
    assert.ok(ctrl.actions[clipName], `missing action ${clipName}`);
  }

  assert.equal(mapMovementStateToClip('grounded', 0, 0, 0), 'idle');
  assert.equal(mapMovementStateToClip('grounded', 3.2, 0.1, 0), 'walk');
  assert.equal(mapMovementStateToClip('grounded', 4.6, 0.4, 0), 'run');
  assert.equal(mapMovementStateToClip('grounded', 6.4, 0.9, 0), 'sprint');
  assert.equal(mapMovementStateToClip('crouching', 0, 0, 0), 'crouchIdle');
  assert.equal(mapMovementStateToClip('crouching', 1.8, 0, 0), 'crouchWalk');
  assert.equal(mapMovementStateToClip('hanging', 0, 0, 0), 'hang');
  assert.equal(mapMovementStateToClip('hanging', 0.75, 0, 0), 'shimmy');

  const c1 = ctrl.update(1 / 60, 'grounded', 6.4, 0.9, 0);
  assert.equal(c1, 'sprint');
  const c2 = ctrl.update(1 / 60, 'hanging', 0, 0, 0);
  assert.equal(c2, 'hang');
  const c3 = ctrl.update(1 / 60, 'mantling', 0, 0, 0);
  assert.equal(c3, 'mantle');

  rig.dispose();
});
