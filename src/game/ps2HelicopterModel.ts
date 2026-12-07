import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const PS2_HELICOPTER_MODEL_URL = './models/ps2-helicopter.glb';

export interface Ps2HelicopterInstance {
  group: THREE.Group;
  model: THREE.Object3D;
  topRotor: THREE.Object3D | null;
  bottomRotor: THREE.Object3D | null;
  tailRotor: THREE.Object3D | null;
  rightDoor: THREE.Object3D | null;
  leftDoor: THREE.Object3D | null;
  rightDoorClosedPos: { x: number; y: number; z: number };
  disposables: { dispose: () => void }[];
}

let cachedAssetPromise: Promise<THREE.Group> | null = null;

function loadBinaryBuffer(url: string): Promise<ArrayBuffer> {
  if (typeof fetch === 'function') {
    return fetch(url)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch ${url}: ${res.status}`);
        }
        return res.arrayBuffer();
      })
      .catch(() => loadBinaryBufferViaXhr(url));
  }
  return loadBinaryBufferViaXhr(url);
}

function loadBinaryBufferViaXhr(url: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    if (typeof XMLHttpRequest === 'undefined') {
      reject(new Error(`No binary loader available for ${url}`));
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      if ((xhr.status >= 200 && xhr.status < 300) || (xhr.status === 0 && xhr.response)) {
        resolve(xhr.response as ArrayBuffer);
      } else {
        reject(new Error(`XHR failed for ${url}: ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error(`XHR network error for ${url}`));
    xhr.send();
  });
}

function applyPs2LookToTexture(tex: THREE.Texture | null | undefined): void {
  if (!tex) return;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
}

function prepareTemplateMaterials(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = false;
    obj.receiveShadow = false;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.flatShading = true;
        mat.roughness = Math.max(0.55, mat.roughness);
        applyPs2LookToTexture(mat.map);
        applyPs2LookToTexture(mat.emissiveMap);
        mat.needsUpdate = true;
      }
    }
  });
}

export function loadPs2HelicopterAsset(): Promise<THREE.Group> {
  if (cachedAssetPromise) {
    return cachedAssetPromise;
  }
  cachedAssetPromise = (async () => {
    const buffer = await loadBinaryBuffer(PS2_HELICOPTER_MODEL_URL);
    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, './models/');
    prepareTemplateMaterials(gltf.scene);
    return gltf.scene;
  })();
  return cachedAssetPromise;
}

export function createPs2HelicopterInstance(
  template: THREE.Group,
  options?: {
    noseDirection?: '-Z' | '+Z';
    scale?: number;
    offset?: { x: number; y: number; z: number };
  },
): Ps2HelicopterInstance {
  const group = new THREE.Group();
  const model = template.clone(true);
  const disposables: { dispose: () => void }[] = [];

  model.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => {
        const cloned = m.clone();
        disposables.push(cloned);
        return cloned;
      });
    } else if (obj.material) {
      const cloned = obj.material.clone();
      obj.material = cloned;
      disposables.push(cloned);
    }
  });

  // Source GLB nose points +X, tail points -X, starboard side door sits at +Z.
  model.rotation.y = options?.noseDirection === '+Z' ? -Math.PI / 2 : Math.PI / 2;
  if (options?.offset) {
    model.position.set(options.offset.x, options.offset.y, options.offset.z);
  }
  if (options?.scale !== undefined) {
    group.scale.setScalar(options.scale);
  }
  group.add(model);

  const topRotor = model.getObjectByName('topRotor') ?? null;
  const bottomRotor = model.getObjectByName('bottomRotor') ?? null;
  const tailRotor = model.getObjectByName('tailRotor') ?? null;
  const rightDoor = model.getObjectByName('rightDoor') ?? null;
  const leftDoor = model.getObjectByName('leftDoor') ?? null;
  const rightDoorClosedPos = rightDoor
    ? { x: rightDoor.position.x, y: rightDoor.position.y, z: rightDoor.position.z }
    : { x: 0, y: 0, z: 0 };

  return {
    group,
    model,
    topRotor,
    bottomRotor,
    tailRotor,
    rightDoor,
    leftDoor,
    rightDoorClosedPos,
    disposables,
  };
}

export function stepPs2HelicopterRotors(
  instance: Pick<Ps2HelicopterInstance, 'topRotor' | 'bottomRotor' | 'tailRotor'>,
  dt: number,
  mainSpeed = 36,
  tailSpeed = 54,
): void {
  if (instance.topRotor) {
    instance.topRotor.rotation.y += dt * mainSpeed;
  }
  if (instance.bottomRotor) {
    instance.bottomRotor.rotation.y -= dt * mainSpeed * 1.05;
  }
  if (instance.tailRotor) {
    instance.tailRotor.rotation.z += dt * tailSpeed;
  }
}

export function applyPs2HelicopterDoorOpen(
  instance: Pick<Ps2HelicopterInstance, 'rightDoor' | 'rightDoorClosedPos'>,
  doorOpen: number,
): void {
  if (!instance.rightDoor) return;
  const k = Math.max(0, Math.min(1, doorOpen));
  instance.rightDoor.position.set(
    instance.rightDoorClosedPos.x - 1.18 * k,
    instance.rightDoorClosedPos.y,
    instance.rightDoorClosedPos.z + 0.09 * k,
  );
}
