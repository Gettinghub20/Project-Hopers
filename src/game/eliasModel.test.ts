import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFingerCurlToBones,
  createElias60Skeleton,
  ELIAS_60_BONE_NAMES,
  ELIAS_60_BONE_PARENTS,
  resolveRigBone,
  STANDARD_TO_60_BONE,
} from './eliasModel';
import { STANDARD_BONE_NAMES } from './characterClips';

test('ELIAS_60_BONE_NAMES contains 60 valid bones with a single root & complete parent map', () => {
  assert.equal(ELIAS_60_BONE_NAMES.length, 60);
  const unique = new Set(ELIAS_60_BONE_NAMES);
  assert.equal(unique.size, 60);

  assert.equal(ELIAS_60_BONE_PARENTS.root, null);
  for (const name of ELIAS_60_BONE_NAMES) {
    const p = ELIAS_60_BONE_PARENTS[name];
    if (name !== 'root') {
      assert.ok(p && unique.has(p), `invalid parent ${String(p)} for ${name}`);
    }
  }

  for (const std of STANDARD_BONE_NAMES) {
    const mapped = STANDARD_TO_60_BONE[std];
    assert.ok(unique.has(mapped), `missing 60-bone mapping for ${std}`);
  }
});

test('createElias60Skeleton creates 60 bones and applyFingerCurlToBones curls fingers smoothly', () => {
  const rig = createElias60Skeleton();

  assert.equal(rig.skeleton.bones.length, 60);
  assert.equal(rig.bones60.pelvis.parent, rig.bones60.root);
  assert.equal(rig.bones60.wrist_led_l.parent, rig.bones60.forearm_l);

  const resolvedHand = resolveRigBone(rig, 'rightHand');
  assert.equal(resolvedHand, rig.bones60.hand_r);
  const resolvedFinger = resolveRigBone(rig, 'index_02_r');
  assert.equal(resolvedFinger, rig.bones60.index_02_r);

  applyFingerCurlToBones(rig.bones60, 'l', 0.85);
  applyFingerCurlToBones(rig.bones60, 'r', 0.1);
  assert.ok(rig.bones60.index_01_l.rotation.z > 0);
  assert.ok(rig.bones60.index_01_r.rotation.z < 0);
  assert.ok(
    Math.abs(rig.bones60.index_01_l.rotation.z) >
      Math.abs(rig.bones60.index_01_r.rotation.z),
  );
});
