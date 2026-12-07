import * as THREE from 'three';
import {
  buildCharacterSkinnedRig,
  type CharacterRigBuildOptions,
  type CharacterRigHandles,
  type CharacterVariant,
} from './characterRig';
import {
  buildCharacterAnimationClips,
  CHARACTER_CLIP_NAMES,
  mapMovementStateToClip,
  type CharacterClipName,
} from './characterClips';
import { STANDARD_TO_60_BONE } from './eliasModel';
import type { MovementState } from './types';

export type HumanoidVariant = CharacterVariant;
export type HumanoidBuildOptions = CharacterRigBuildOptions;
export type HumanoidRigHandles = CharacterRigHandles;

/**
 * Builds a low-poly PS2-era humanoid SkinnedMesh (1,500-3,000 triangles) with a 21-bone Skeleton
 * backed by the canonical skeleton & SkinnedMesh system in `characterRig.ts`.
 */
export function buildHumanoidSkinnedRig(
  options: HumanoidBuildOptions = {},
): HumanoidRigHandles {
  return buildCharacterSkinnedRig(options);
}

/**
 * AnimationMixer state machine driving the 21 character clips with smooth crossfading,
 * locomotion speed blending, and support for post-mixer IK/procedural layering.
 */
export class HumanoidAnimationController {
  public readonly rig: HumanoidRigHandles;
  public readonly mixer: THREE.AnimationMixer;
  public readonly clips: Record<CharacterClipName, THREE.AnimationClip>;
  public readonly actions: Record<CharacterClipName, THREE.AnimationAction>;
  public currentClip: CharacterClipName = 'idle';

  constructor(rig: HumanoidRigHandles) {
    this.rig = rig;
    this.mixer = new THREE.AnimationMixer(rig.root);
    this.clips = buildCharacterAnimationClips(
      rig.restPositions,
      rig.isElias60 ? STANDARD_TO_60_BONE : undefined,
    );
    this.actions = {} as Record<CharacterClipName, THREE.AnimationAction>;

    for (const name of CHARACTER_CLIP_NAMES) {
      const clip = this.clips[name];
      const action = this.mixer.clipAction(clip);
      const isLoop =
        name !== 'jump' &&
        name !== 'land' &&
        name !== 'roll' &&
        name !== 'vault' &&
        name !== 'mantle' &&
        name !== 'getUp' &&
        name !== 'deadSplat';
      action.loop = isLoop ? THREE.LoopRepeat : THREE.LoopOnce;
      action.clampWhenFinished = !isLoop;
      action.enabled = true;
      action.setEffectiveWeight(name === 'idle' ? 1 : 0);
      action.play();
      this.actions[name] = action;
    }
  }

  public update(
    dt: number,
    moveState: MovementState,
    horizSpeed: number,
    sprintBlend: number,
    vy: number,
    timeScale = 1.0,
  ): CharacterClipName {
    const targetClip = mapMovementStateToClip(moveState, horizSpeed, sprintBlend, vy);

    if (targetClip !== this.currentClip) {
      const prev = this.actions[this.currentClip];
      const next = this.actions[targetClip];
      const fadeDuration =
        targetClip === 'roll' ||
        targetClip === 'vault' ||
        targetClip === 'mantle' ||
        targetClip === 'hang' ||
        targetClip === 'deadSplat'
          ? 0.08
          : 0.16;
      next.reset();
      next.setEffectiveWeight(1);
      next.play();
      prev.crossFadeTo(next, fadeDuration, false);
      this.currentClip = targetClip;
    }

    // Scale playback rate smoothly with movement cadence
    const activeAction = this.actions[this.currentClip];
    if (this.currentClip === 'walk') {
      activeAction.timeScale = THREE.MathUtils.clamp(horizSpeed / 3.2, 0.55, 1.35) * timeScale;
    } else if (this.currentClip === 'run' || this.currentClip === 'sprint') {
      activeAction.timeScale = THREE.MathUtils.clamp(horizSpeed / 5.4, 0.75, 1.35) * timeScale;
    } else if (this.currentClip === 'crouchWalk') {
      activeAction.timeScale = THREE.MathUtils.clamp(horizSpeed / 1.9, 0.5, 1.25) * timeScale;
    } else {
      activeAction.timeScale = timeScale;
    }

    this.mixer.update(Math.max(0.0001, dt));
    return this.currentClip;
  }

  public playClipDirect(name: CharacterClipName, timeScale = 1.0, dt = 0.016): void {
    if (name !== this.currentClip) {
      const prev = this.actions[this.currentClip];
      const next = this.actions[name];
      next.reset();
      next.setEffectiveWeight(1);
      next.play();
      prev.crossFadeTo(next, 0.16, false);
      this.currentClip = name;
    }
    this.actions[name].timeScale = timeScale;
    this.mixer.update(Math.max(0.0001, dt));
  }
}
