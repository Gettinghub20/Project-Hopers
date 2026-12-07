import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  applyPs2HelicopterDoorOpen,
  createPs2HelicopterInstance,
  stepPs2HelicopterRotors,
} from './ps2HelicopterModel';

test('public/models/ps2-helicopter.glb is a valid glTF 2.0 binary with coaxial rotors and doors', () => {
  const glbPath = path.resolve(process.cwd(), 'public/models/ps2-helicopter.glb');
  assert.equal(fs.existsSync(glbPath), true);

  const buf = fs.readFileSync(glbPath);
  assert.equal(buf.subarray(0, 4).toString('utf8'), 'glTF');
  assert.equal(buf.readUInt32LE(4), 2);
  assert.equal(buf.readUInt32LE(8), buf.length);

  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
    nodes: { name?: string }[];
  };
  const nodeNames = new Set(gltf.nodes.map((n) => n.name).filter(Boolean));
  for (const required of ['topRotor', 'bottomRotor', 'tailRotor', 'rightDoor', 'leftDoor']) {
    assert.equal(nodeNames.has(required), true, `missing GLB node ${required}`);
  }
});

test('createPs2HelicopterInstance orients nose, spins coaxial/tail rotors, and slides rightDoor', () => {
  const template = new THREE.Group();
  const topRotor = new THREE.Object3D();
  topRotor.name = 'topRotor';
  const bottomRotor = new THREE.Object3D();
  bottomRotor.name = 'bottomRotor';
  const tailRotor = new THREE.Object3D();
  tailRotor.name = 'tailRotor';
  const rightDoor = new THREE.Object3D();
  rightDoor.name = 'rightDoor';
  rightDoor.position.set(1.03, 0.33, 1.04);
  const leftDoor = new THREE.Object3D();
  leftDoor.name = 'leftDoor';
  template.add(topRotor, bottomRotor, tailRotor, rightDoor, leftDoor);

  const cutInstance = createPs2HelicopterInstance(template, { noseDirection: '-Z', scale: 0.85 });
  assert.ok(Math.abs(cutInstance.model.rotation.y - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(cutInstance.group.scale.x - 0.85) < 1e-6);

  stepPs2HelicopterRotors(cutInstance, 0.5, 10, 20);
  assert.ok(cutInstance.topRotor!.rotation.y > 0);
  assert.ok(cutInstance.bottomRotor!.rotation.y < 0);
  assert.ok(cutInstance.tailRotor!.rotation.z > 0);

  applyPs2HelicopterDoorOpen(cutInstance, 1);
  assert.ok(cutInstance.rightDoor!.position.x < cutInstance.rightDoorClosedPos.x - 1.0);
  assert.ok(cutInstance.rightDoor!.position.z > cutInstance.rightDoorClosedPos.z);

  const patrolInstance = createPs2HelicopterInstance(template, { noseDirection: '+Z' });
  assert.ok(Math.abs(patrolInstance.model.rotation.y + Math.PI / 2) < 1e-6);
});
