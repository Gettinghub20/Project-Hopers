import * as THREE from 'three';
import type { MovementState } from './types';

export type StandardBoneName =
  | 'hips'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'leftShoulder'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'leftHand'
  | 'rightShoulder'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'rightHand'
  | 'leftThigh'
  | 'leftShin'
  | 'leftFoot'
  | 'leftToe'
  | 'rightThigh'
  | 'rightShin'
  | 'rightFoot'
  | 'rightToe';

export const STANDARD_BONE_NAMES: readonly StandardBoneName[] = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftUpperArm',
  'leftForearm',
  'leftHand',
  'rightShoulder',
  'rightUpperArm',
  'rightForearm',
  'rightHand',
  'leftThigh',
  'leftShin',
  'leftFoot',
  'leftToe',
  'rightThigh',
  'rightShin',
  'rightFoot',
  'rightToe',
] as const;

export type CharacterClipName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'crouchIdle'
  | 'crouchWalk'
  | 'jump'
  | 'fall'
  | 'land'
  | 'roll'
  | 'vault'
  | 'mantle'
  | 'hang'
  | 'shimmy'
  | 'pipeClimb'
  | 'ladderClimb'
  | 'ladderSlide'
  | 'fenceClimb'
  | 'collapsed'
  | 'getUp'
  | 'deadSplat';

export const CHARACTER_CLIP_NAMES: readonly CharacterClipName[] = [
  'idle',
  'walk',
  'run',
  'sprint',
  'crouchIdle',
  'crouchWalk',
  'jump',
  'fall',
  'land',
  'roll',
  'vault',
  'mantle',
  'hang',
  'shimmy',
  'pipeClimb',
  'ladderClimb',
  'ladderSlide',
  'fenceClimb',
  'collapsed',
  'getUp',
  'deadSplat',
] as const;

export interface BoneTrackData {
  /** Keyframes of [timeSec, rx, ry, rz] Euler XYZ radians */
  rot?: ReadonlyArray<readonly [number, number, number, number]>;
  /** Optional local bone position offset keyframes [timeSec, dx, dy, dz] added to rest position */
  posOffset?: ReadonlyArray<readonly [number, number, number, number]>;
}

export interface EditableClipDef {
  duration: number;
  loop: boolean;
  bones: Partial<Record<StandardBoneName, BoneTrackData>>;
}

/**
 * Editable keyframe animation library for Elias & humanoid NPCs.
 * Rotations are local XYZ Euler radians relative to the anatomical T/A-down bind pose
 * (arms hang straight down along -Y in bind pose, legs straight down along -Y, facing -Z).
 */
export const CHARACTER_CLIP_DATA: Record<CharacterClipName, EditableClipDef> = {
  idle: {
    duration: 2.6,
    loop: true,
    bones: {
      hips: {
        rot: [
          [0, 0, 0.02, 0.01],
          [1.3, 0, -0.02, -0.01],
          [2.6, 0, 0.02, 0.01],
        ],
        posOffset: [
          [0, 0, 0, 0],
          [1.3, 0.012, -0.008, 0],
          [2.6, 0, 0, 0],
        ],
      },
      spine: {
        rot: [
          [0, 0.03, 0, 0],
          [1.3, 0.055, 0, 0],
          [2.6, 0.03, 0, 0],
        ],
      },
      chest: {
        rot: [
          [0, 0.02, 0, 0],
          [1.3, 0.05, 0, 0],
          [2.6, 0.02, 0, 0],
        ],
      },
      head: {
        rot: [
          [0, -0.02, -0.03, 0],
          [1.3, -0.04, 0.03, 0],
          [2.6, -0.02, -0.03, 0],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, -0.04, 0, -0.06],
          [1.3, -0.02, 0, -0.08],
          [2.6, -0.04, 0, -0.06],
        ],
      },
      leftForearm: {
        rot: [
          [0, 0.16, 0, 0],
          [1.3, 0.2, 0, 0],
          [2.6, 0.16, 0, 0],
        ],
      },
      rightUpperArm: {
        rot: [
          [0, -0.04, 0, 0.06],
          [1.3, -0.02, 0, 0.08],
          [2.6, -0.04, 0, 0.06],
        ],
      },
      rightForearm: {
        rot: [
          [0, 0.16, 0, 0],
          [1.3, 0.2, 0, 0],
          [2.6, 0.16, 0, 0],
        ],
      },
      leftThigh: {
        rot: [
          [0, 0.02, 0, -0.02],
          [2.6, 0.02, 0, -0.02],
        ],
      },
      leftShin: {
        rot: [
          [0, -0.04, 0, 0],
          [2.6, -0.04, 0, 0],
        ],
      },
      rightThigh: {
        rot: [
          [0, -0.02, 0, 0.02],
          [2.6, -0.02, 0, 0.02],
        ],
      },
      rightShin: {
        rot: [
          [0, -0.04, 0, 0],
          [2.6, -0.04, 0, 0],
        ],
      },
    },
  },

  walk: {
    duration: 0.96,
    loop: true,
    bones: {
      hips: {
        rot: [
          [0, 0.02, 0.04, -0.02],
          [0.24, 0.03, 0, 0],
          [0.48, 0.02, -0.04, 0.02],
          [0.72, 0.03, 0, 0],
          [0.96, 0.02, 0.04, -0.02],
        ],
        posOffset: [
          [0, 0, -0.015, 0],
          [0.24, 0, 0.012, 0],
          [0.48, 0, -0.015, 0],
          [0.72, 0, 0.012, 0],
          [0.96, 0, -0.015, 0],
        ],
      },
      chest: {
        rot: [
          [0, 0.04, -0.05, 0],
          [0.48, 0.04, 0.05, 0],
          [0.96, 0.04, -0.05, 0],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, -0.26, 0, -0.05],
          [0.48, 0.24, 0, -0.05],
          [0.96, -0.26, 0, -0.05],
        ],
      },
      leftForearm: {
        rot: [
          [0, 0.34, 0, 0],
          [0.48, 0.2, 0, 0],
          [0.96, 0.34, 0, 0],
        ],
      },
      rightUpperArm: {
        rot: [
          [0, 0.24, 0, 0.05],
          [0.48, -0.26, 0, 0.05],
          [0.96, 0.24, 0, 0.05],
        ],
      },
      rightForearm: {
        rot: [
          [0, 0.2, 0, 0],
          [0.48, 0.34, 0, 0],
          [0.96, 0.2, 0, 0],
        ],
      },
      leftThigh: {
        rot: [
          [0, 0.44, 0, -0.02],
          [0.24, 0.06, 0, -0.02],
          [0.48, -0.36, 0, -0.02],
          [0.72, 0.16, 0, -0.02],
          [0.96, 0.44, 0, -0.02],
        ],
      },
      leftShin: {
        rot: [
          [0, -0.14, 0, 0],
          [0.24, -0.22, 0, 0],
          [0.48, -0.35, 0, 0],
          [0.72, -0.78, 0, 0],
          [0.96, -0.14, 0, 0],
        ],
      },
      rightThigh: {
        rot: [
          [0, -0.36, 0, 0.02],
          [0.24, 0.16, 0, 0.02],
          [0.48, 0.44, 0, 0.02],
          [0.72, 0.06, 0, 0.02],
          [0.96, -0.36, 0, 0.02],
        ],
      },
      rightShin: {
        rot: [
          [0, -0.35, 0, 0],
          [0.24, -0.78, 0, 0],
          [0.48, -0.14, 0, 0],
          [0.72, -0.22, 0, 0],
          [0.96, -0.35, 0, 0],
        ],
      },
    },
  },

  run: {
    duration: 0.72,
    loop: true,
    bones: {
      hips: {
        rot: [
          [0, 0.08, 0.07, -0.03],
          [0.18, 0.09, 0, 0],
          [0.36, 0.08, -0.07, 0.03],
          [0.54, 0.09, 0, 0],
          [0.72, 0.08, 0.07, -0.03],
        ],
        posOffset: [
          [0, 0, -0.03, 0],
          [0.18, 0, 0.025, 0],
          [0.36, 0, -0.03, 0],
          [0.54, 0, 0.025, 0],
          [0.72, 0, -0.03, 0],
        ],
      },
      chest: {
        rot: [
          [0, 0.12, -0.09, 0],
          [0.36, 0.12, 0.09, 0],
          [0.72, 0.12, -0.09, 0],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, -0.45, 0, -0.08],
          [0.36, 0.42, 0, -0.08],
          [0.72, -0.45, 0, -0.08],
        ],
      },
      leftForearm: {
        rot: [
          [0, 0.65, 0, 0],
          [0.36, 0.92, 0, 0],
          [0.72, 0.65, 0, 0],
        ],
      },
      rightUpperArm: {
        rot: [
          [0, 0.42, 0, 0.08],
          [0.36, -0.45, 0, 0.08],
          [0.72, 0.42, 0, 0.08],
        ],
      },
      rightForearm: {
        rot: [
          [0, 0.92, 0, 0],
          [0.36, 0.65, 0, 0],
          [0.72, 0.92, 0, 0],
        ],
      },
      leftThigh: {
        rot: [
          [0, 0.68, 0, -0.02],
          [0.18, 0.05, 0, -0.02],
          [0.36, -0.56, 0, -0.02],
          [0.54, 0.34, 0, -0.02],
          [0.72, 0.68, 0, -0.02],
        ],
      },
      leftShin: {
        rot: [
          [0, -0.24, 0, 0],
          [0.18, -0.34, 0, 0],
          [0.36, -0.52, 0, 0],
          [0.54, -1.25, 0, 0],
          [0.72, -0.24, 0, 0],
        ],
      },
      rightThigh: {
        rot: [
          [0, -0.56, 0, 0.02],
          [0.18, 0.34, 0, 0.02],
          [0.36, 0.68, 0, 0.02],
          [0.54, 0.05, 0, 0.02],
          [0.72, -0.56, 0, 0.02],
        ],
      },
      rightShin: {
        rot: [
          [0, -0.52, 0, 0],
          [0.18, -1.25, 0, 0],
          [0.36, -0.24, 0, 0],
          [0.54, -0.34, 0, 0],
          [0.72, -0.52, 0, 0],
        ],
      },
    },
  },

  sprint: {
    duration: 0.56,
    loop: true,
    bones: {
      hips: {
        rot: [
          [0, 0.14, 0.1, -0.04],
          [0.14, 0.16, 0, 0],
          [0.28, 0.14, -0.1, 0.04],
          [0.42, 0.16, 0, 0],
          [0.56, 0.14, 0.1, -0.04],
        ],
        posOffset: [
          [0, 0, -0.045, 0],
          [0.14, 0, 0.032, 0],
          [0.28, 0, -0.045, 0],
          [0.42, 0, 0.032, 0],
          [0.56, 0, -0.045, 0],
        ],
      },
      spine: { rot: [[0, 0.12, 0, 0], [0.56, 0.12, 0, 0]] },
      chest: {
        rot: [
          [0, 0.16, -0.13, 0],
          [0.28, 0.16, 0.13, 0],
          [0.56, 0.16, -0.13, 0],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, -0.62, 0, -0.1],
          [0.28, 0.58, 0, -0.1],
          [0.56, -0.62, 0, -0.1],
        ],
      },
      leftForearm: {
        rot: [
          [0, 0.85, 0, 0],
          [0.28, 1.24, 0, 0],
          [0.56, 0.85, 0, 0],
        ],
      },
      rightUpperArm: {
        rot: [
          [0, 0.58, 0, 0.1],
          [0.28, -0.62, 0, 0.1],
          [0.56, 0.58, 0, 0.1],
        ],
      },
      rightForearm: {
        rot: [
          [0, 1.24, 0, 0],
          [0.28, 0.85, 0, 0],
          [0.56, 1.24, 0, 0],
        ],
      },
      leftThigh: {
        rot: [
          [0, 0.92, 0, -0.02],
          [0.14, 0.12, 0, -0.02],
          [0.28, -0.74, 0, -0.02],
          [0.42, 0.52, 0, -0.02],
          [0.56, 0.92, 0, -0.02],
        ],
      },
      leftShin: {
        rot: [
          [0, -0.28, 0, 0],
          [0.14, -0.38, 0, 0],
          [0.28, -0.68, 0, 0],
          [0.42, -1.48, 0, 0],
          [0.56, -0.28, 0, 0],
        ],
      },
      rightThigh: {
        rot: [
          [0, -0.74, 0, 0.02],
          [0.14, 0.52, 0, 0.02],
          [0.28, 0.92, 0, 0.02],
          [0.42, 0.12, 0, 0.02],
          [0.56, -0.74, 0, 0.02],
        ],
      },
      rightShin: {
        rot: [
          [0, -0.68, 0, 0],
          [0.14, -1.48, 0, 0],
          [0.28, -0.28, 0, 0],
          [0.42, -0.38, 0, 0],
          [0.56, -0.68, 0, 0],
        ],
      },
    },
  },

  crouchIdle: {
    duration: 2.2,
    loop: true,
    bones: {
      hips: {
        posOffset: [
          [0, 0, -0.42, 0.06],
          [1.1, 0, -0.43, 0.06],
          [2.2, 0, -0.42, 0.06],
        ],
      },
      spine: { rot: [[0, 0.18, 0, 0], [2.2, 0.18, 0, 0]] },
      chest: {
        rot: [
          [0, 0.16, 0, 0],
          [1.1, 0.19, 0, 0],
          [2.2, 0.16, 0, 0],
        ],
      },
      leftUpperArm: { rot: [[0, 0.25, 0.15, -0.14], [2.2, 0.25, 0.15, -0.14]] },
      leftForearm: { rot: [[0, 0.72, 0, 0], [2.2, 0.72, 0, 0]] },
      rightUpperArm: { rot: [[0, 0.25, -0.15, 0.14], [2.2, 0.25, -0.15, 0.14]] },
      rightForearm: { rot: [[0, 0.72, 0, 0], [2.2, 0.72, 0, 0]] },
      // Back knee kneeling near floor, front foot planted forward
      leftThigh: { rot: [[0, -0.18, 0.06, -0.08], [2.2, -0.18, 0.06, -0.08]] },
      leftShin: { rot: [[0, -1.46, 0, 0], [2.2, -1.46, 0, 0]] },
      rightThigh: { rot: [[0, 1.28, -0.06, 0.08], [2.2, 1.28, -0.06, 0.08]] },
      rightShin: { rot: [[0, -1.32, 0, 0], [2.2, -1.32, 0, 0]] },
    },
  },

  crouchWalk: {
    duration: 1.04,
    loop: true,
    bones: {
      hips: {
        posOffset: [
          [0, -0.022, -0.34, 0.06],
          [0.52, 0.022, -0.34, 0.06],
          [1.04, -0.022, -0.34, 0.06],
        ],
      },
      spine: { rot: [[0, 0.16, 0, 0], [1.04, 0.16, 0, 0]] },
      chest: {
        rot: [
          [0, 0.14, -0.06, 0],
          [0.52, 0.14, 0.06, 0],
          [1.04, 0.14, -0.06, 0],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, 0.12, 0.12, -0.14],
          [0.52, 0.38, 0.12, -0.14],
          [1.04, 0.12, 0.12, -0.14],
        ],
      },
      leftForearm: { rot: [[0, 0.82, 0, 0], [1.04, 0.82, 0, 0]] },
      rightUpperArm: {
        rot: [
          [0, 0.38, -0.12, 0.14],
          [0.52, 0.12, -0.12, 0.14],
          [1.04, 0.38, -0.12, 0.14],
        ],
      },
      rightForearm: { rot: [[0, 0.82, 0, 0], [1.04, 0.82, 0, 0]] },
      leftThigh: {
        rot: [
          [0, 1.38, 0.03, -0.06],
          [0.52, 0.54, 0.03, -0.06],
          [1.04, 1.38, 0.03, -0.06],
        ],
      },
      leftShin: {
        rot: [
          [0, -1.42, 0, 0],
          [0.52, -1.68, 0, 0],
          [1.04, -1.42, 0, 0],
        ],
      },
      rightThigh: {
        rot: [
          [0, 0.54, -0.03, 0.06],
          [0.52, 1.38, -0.03, 0.06],
          [1.04, 0.54, -0.03, 0.06],
        ],
      },
      rightShin: {
        rot: [
          [0, -1.68, 0, 0],
          [0.52, -1.42, 0, 0],
          [1.04, -1.68, 0, 0],
        ],
      },
    },
  },

  jump: {
    duration: 0.45,
    loop: false,
    bones: {
      chest: { rot: [[0, 0.1, 0, 0], [0.45, 0.14, 0, 0]] },
      leftUpperArm: { rot: [[0, 0.65, 0.15, -0.22], [0.45, 1.05, 0.15, -0.28]] },
      leftForearm: { rot: [[0, 0.82, 0, 0], [0.45, 0.62, 0, 0]] },
      rightUpperArm: { rot: [[0, 0.85, -0.15, 0.22], [0.45, 1.15, -0.15, 0.28]] },
      rightForearm: { rot: [[0, 0.68, 0, 0], [0.45, 0.54, 0, 0]] },
      leftThigh: { rot: [[0, 0.85, 0, -0.04], [0.45, 0.62, 0, -0.04]] },
      leftShin: { rot: [[0, -1.35, 0, 0], [0.45, -1.05, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, 0, 0.04], [0.45, 0.28, 0, 0.04]] },
      rightShin: { rot: [[0, -0.45, 0, 0], [0.45, -0.62, 0, 0]] },
    },
  },

  fall: {
    duration: 0.8,
    loop: true,
    bones: {
      chest: {
        rot: [
          [0, 0.18, 0, 0],
          [0.4, 0.24, 0, 0],
          [0.8, 0.18, 0, 0],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, 1.08, 0.22, -0.35],
          [0.4, 1.24, 0.26, -0.42],
          [0.8, 1.08, 0.22, -0.35],
        ],
      },
      leftForearm: { rot: [[0, 0.56, 0, 0], [0.8, 0.56, 0, 0]] },
      rightUpperArm: {
        rot: [
          [0, 1.18, -0.22, 0.35],
          [0.4, 1.02, -0.26, 0.42],
          [0.8, 1.18, -0.22, 0.35],
        ],
      },
      rightForearm: { rot: [[0, 0.58, 0, 0], [0.8, 0.58, 0, 0]] },
      leftThigh: { rot: [[0, 0.42, 0, -0.06], [0.8, 0.42, 0, -0.06]] },
      leftShin: { rot: [[0, -0.78, 0, 0], [0.8, -0.78, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, 0, 0.06], [0.8, 0.18, 0, 0.06]] },
      rightShin: { rot: [[0, -0.48, 0, 0], [0.8, -0.48, 0, 0]] },
    },
  },

  land: {
    duration: 0.32,
    loop: false,
    bones: {
      hips: {
        posOffset: [
          [0, 0, -0.28, 0.04],
          [0.14, 0, -0.34, 0.06],
          [0.32, 0, 0, 0],
        ],
      },
      chest: { rot: [[0, 0.24, 0, 0], [0.14, 0.32, 0, 0], [0.32, 0.06, 0, 0]] },
      leftUpperArm: { rot: [[0, 0.45, 0, -0.25], [0.32, 0.04, 0, -0.08]] },
      rightUpperArm: { rot: [[0, 0.45, 0, 0.25], [0.32, 0.04, 0, 0.08]] },
      leftThigh: { rot: [[0, 0.92, 0, -0.05], [0.32, 0.06, 0, -0.02]] },
      leftShin: { rot: [[0, -1.25, 0, 0], [0.32, -0.1, 0, 0]] },
      rightThigh: { rot: [[0, 0.84, 0, 0.05], [0.32, 0.06, 0, 0.02]] },
      rightShin: { rot: [[0, -1.18, 0, 0], [0.32, -0.1, 0, 0]] },
    },
  },

  roll: {
    duration: 0.56,
    loop: false,
    bones: {
      hips: {
        rot: [
          [0, 0, 0, 0],
          [0.14, -Math.PI * 0.5, 0, 0],
          [0.28, -Math.PI, 0, 0],
          [0.42, -Math.PI * 1.5, 0, 0],
          [0.56, -Math.PI * 2, 0, 0],
        ],
        posOffset: [
          [0, 0, -0.32, 0],
          [0.28, 0, -0.56, 0],
          [0.56, 0, -0.2, 0],
        ],
      },
      spine: { rot: [[0, 0.45, 0, 0], [0.56, 0.25, 0, 0]] },
      chest: { rot: [[0, 0.52, 0, 0], [0.56, 0.22, 0, 0]] },
      leftUpperArm: { rot: [[0, 0.85, 0.25, -0.1], [0.56, 0.45, 0.1, -0.1]] },
      leftForearm: { rot: [[0, 1.45, 0, 0], [0.56, 0.85, 0, 0]] },
      rightUpperArm: { rot: [[0, 0.85, -0.25, 0.1], [0.56, 0.45, -0.1, 0.1]] },
      rightForearm: { rot: [[0, 1.45, 0, 0], [0.56, 0.85, 0, 0]] },
      leftThigh: { rot: [[0, 1.42, 0, -0.1], [0.56, 0.72, 0, -0.04]] },
      leftShin: { rot: [[0, -1.75, 0, 0], [0.56, -1.05, 0, 0]] },
      rightThigh: { rot: [[0, 1.36, 0, 0.1], [0.56, 0.68, 0, 0.04]] },
      rightShin: { rot: [[0, -1.68, 0, 0], [0.56, -0.95, 0, 0]] },
    },
  },

  vault: {
    duration: 0.48,
    loop: false,
    bones: {
      hips: {
        rot: [
          [0, 0, 0, 0],
          [0.24, 0.44, -0.56, 0.86],
          [0.48, 0, 0, 0],
        ],
        posOffset: [
          [0, 0, 0, 0],
          [0.24, 0.12, 0.06, 0],
          [0.48, 0, 0, 0],
        ],
      },
      chest: {
        rot: [
          [0, 0.22, 0, 0],
          [0.24, 0.38, 0, -0.32],
          [0.48, 0.12, 0, 0],
        ],
      },
      leftUpperArm: { rot: [[0, 1.22, 0.12, -0.18], [0.24, 0.65, 0.08, -0.12], [0.48, 0.24, 0, -0.1]] },
      leftForearm: { rot: [[0, 0.42, 0, 0], [0.24, 0.36, 0, 0], [0.48, 0.48, 0, 0]] },
      rightUpperArm: { rot: [[0, 1.22, -0.12, 0.18], [0.24, 0.65, -0.08, 0.12], [0.48, 0.24, 0, 0.1]] },
      rightForearm: { rot: [[0, 0.42, 0, 0], [0.24, 0.36, 0, 0], [0.48, 0.48, 0, 0]] },
      leftThigh: { rot: [[0, 0.4, 0, 0], [0.24, 1.56, -0.36, -0.68], [0.48, 0.32, 0, 0]] },
      leftShin: { rot: [[0, -0.5, 0, 0], [0.24, -1.62, 0, 0], [0.48, -0.45, 0, 0]] },
      rightThigh: { rot: [[0, 0.3, 0, 0], [0.24, 1.42, -0.28, -0.56], [0.48, 0.22, 0, 0]] },
      rightShin: { rot: [[0, -0.4, 0, 0], [0.24, -1.48, 0, 0], [0.48, -0.35, 0, 0]] },
    },
  },

  mantle: {
    duration: 0.68,
    loop: false,
    bones: {
      hips: {
        rot: [
          [0, 0.08, 0, 0],
          [0.34, 0.22, 0, 0],
          [0.68, 0.04, 0, 0],
        ],
      },
      chest: {
        rot: [
          [0, 0.16, 0, 0],
          [0.34, 0.36, 0, 0],
          [0.68, 0.1, 0, 0],
        ],
      },
      // Straight overhead arms push down while palms remain planted
      leftUpperArm: {
        rot: [
          [0, 2.75, 0.08, -0.06],
          [0.34, 1.45, 0.12, -0.14],
          [0.68, 0.42, 0.08, -0.1],
        ],
      },
      leftForearm: {
        rot: [
          [0, 0.34, 0, 0],
          [0.34, 1.15, 0, 0],
          [0.68, 0.56, 0, 0],
        ],
      },
      rightUpperArm: {
        rot: [
          [0, 2.75, -0.08, 0.06],
          [0.34, 1.45, -0.12, 0.14],
          [0.68, 0.42, -0.08, 0.1],
        ],
      },
      rightForearm: {
        rot: [
          [0, 0.34, 0, 0],
          [0.34, 1.15, 0, 0],
          [0.68, 0.56, 0, 0],
        ],
      },
      leftThigh: { rot: [[0, 0.25, 0, -0.1], [0.34, 1.38, 0, -0.16], [0.68, 0.18, 0, -0.04]] },
      leftShin: { rot: [[0, -0.45, 0, 0], [0.34, -1.58, 0, 0], [0.68, -0.28, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, 0, 0.1], [0.42, 1.22, 0, 0.12], [0.68, 0.1, 0, 0.04]] },
      rightShin: { rot: [[0, -0.35, 0, 0], [0.42, -1.42, 0, 0], [0.68, -0.18, 0, 0]] },
    },
  },

  hang: {
    duration: 2.0,
    loop: true,
    bones: {
      hips: {
        posOffset: [
          [0, 0, -0.26, 0.04],
          [1.0, 0, -0.24, 0.04],
          [2.0, 0, -0.26, 0.04],
        ],
      },
      chest: { rot: [[0, -0.04, 0, 0], [1.0, -0.02, 0, 0], [2.0, -0.04, 0, 0]] },
      // Straight-arm overhead hang (elbow bend <= 22 deg ~ 0.38 rad)
      leftUpperArm: { rot: [[0, 2.74, 0.06, -0.06], [2.0, 2.74, 0.06, -0.06]] },
      leftForearm: { rot: [[0, 0.35, 0, 0], [2.0, 0.35, 0, 0]] },
      rightUpperArm: { rot: [[0, 2.74, -0.06, 0.06], [2.0, 2.74, -0.06, 0.06]] },
      rightForearm: { rot: [[0, 0.35, 0, 0], [2.0, 0.35, 0, 0]] },
      leftThigh: { rot: [[0, 0.14, 0, -0.04], [1.0, 0.24, 0, -0.04], [2.0, 0.14, 0, -0.04]] },
      leftShin: { rot: [[0, -0.32, 0, 0], [1.0, -0.44, 0, 0], [2.0, -0.32, 0, 0]] },
      rightThigh: { rot: [[0, 0.08, 0, 0.04], [1.0, 0.02, 0, 0.04], [2.0, 0.08, 0, 0.04]] },
      rightShin: { rot: [[0, -0.26, 0, 0], [1.0, -0.2, 0, 0], [2.0, -0.26, 0, 0]] },
    },
  },

  shimmy: {
    duration: 0.88,
    loop: true,
    bones: {
      hips: {
        posOffset: [
          [0, -0.02, -0.27, 0.04],
          [0.44, 0.02, -0.23, 0.04],
          [0.88, -0.02, -0.27, 0.04],
        ],
      },
      leftUpperArm: {
        rot: [
          [0, 2.86, 0.08, -0.14],
          [0.44, 2.62, 0.08, 0.04],
          [0.88, 2.86, 0.08, -0.14],
        ],
      },
      leftForearm: {
        rot: [
          [0, 0.28, 0, 0],
          [0.44, 0.42, 0, 0],
          [0.88, 0.28, 0, 0],
        ],
      },
      rightUpperArm: {
        rot: [
          [0, 2.62, -0.08, -0.04],
          [0.44, 2.86, -0.08, 0.14],
          [0.88, 2.62, -0.08, -0.04],
        ],
      },
      rightForearm: {
        rot: [
          [0, 0.42, 0, 0],
          [0.44, 0.28, 0, 0],
          [0.88, 0.42, 0, 0],
        ],
      },
      leftThigh: { rot: [[0, 0.16, 0, -0.06], [0.44, 0.08, 0, -0.02], [0.88, 0.16, 0, -0.06]] },
      leftShin: { rot: [[0, -0.34, 0, 0], [0.88, -0.34, 0, 0]] },
      rightThigh: { rot: [[0, 0.08, 0, 0.02], [0.44, 0.16, 0, 0.06], [0.88, 0.08, 0, 0.02]] },
      rightShin: { rot: [[0, -0.34, 0, 0], [0.88, -0.34, 0, 0]] },
    },
  },

  pipeClimb: {
    duration: 1.0,
    loop: true,
    bones: {
      chest: { rot: [[0, 0.06, -0.05, 0], [0.5, 0.06, 0.05, 0], [1.0, 0.06, -0.05, 0]] },
      leftUpperArm: {
        rot: [
          [0, 2.15, 0.24, -0.08],
          [0.5, 1.35, 0.24, -0.08],
          [1.0, 2.15, 0.24, -0.08],
        ],
      },
      leftForearm: { rot: [[0, 0.34, 0, 0], [0.5, 1.38, 0, 0], [1.0, 0.34, 0, 0]] },
      rightUpperArm: {
        rot: [
          [0, 1.35, -0.24, 0.08],
          [0.5, 2.15, -0.24, 0.08],
          [1.0, 1.35, -0.24, 0.08],
        ],
      },
      rightForearm: { rot: [[0, 1.38, 0, 0], [0.5, 0.34, 0, 0], [1.0, 1.38, 0, 0]] },
      leftThigh: { rot: [[0, 0.9, 0, -0.08], [0.5, 0.18, 0, -0.08], [1.0, 0.9, 0, -0.08]] },
      leftShin: { rot: [[0, -1.36, 0, 0], [0.5, -0.92, 0, 0], [1.0, -1.36, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, 0, 0.08], [0.5, 0.9, 0, 0.08], [1.0, 0.18, 0, 0.08]] },
      rightShin: { rot: [[0, -0.92, 0, 0], [0.5, -1.36, 0, 0], [1.0, -0.92, 0, 0]] },
    },
  },

  ladderClimb: {
    duration: 0.68,
    loop: true,
    bones: {
      chest: { rot: [[0, 0.08, -0.04, 0], [0.34, 0.08, 0.04, 0], [0.68, 0.08, -0.04, 0]] },
      leftUpperArm: {
        rot: [
          [0, 2.05, 0.12, -0.08],
          [0.34, 1.4, 0.12, -0.08],
          [0.68, 2.05, 0.12, -0.08],
        ],
      },
      leftForearm: { rot: [[0, 0.52, 0, 0], [0.34, 1.24, 0, 0], [0.68, 0.52, 0, 0]] },
      rightUpperArm: {
        rot: [
          [0, 1.4, -0.12, 0.08],
          [0.34, 2.05, -0.12, 0.08],
          [0.68, 1.4, -0.12, 0.08],
        ],
      },
      rightForearm: { rot: [[0, 1.24, 0, 0], [0.34, 0.52, 0, 0], [0.68, 1.24, 0, 0]] },
      leftThigh: { rot: [[0, 0.9, 0, -0.08], [0.34, 0.18, 0, -0.08], [0.68, 0.9, 0, -0.08]] },
      leftShin: { rot: [[0, -1.36, 0, 0], [0.34, -0.92, 0, 0], [0.68, -1.36, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, 0, 0.08], [0.34, 0.9, 0, 0.08], [0.68, 0.18, 0, 0.08]] },
      rightShin: { rot: [[0, -0.92, 0, 0], [0.34, -1.36, 0, 0], [0.68, -0.92, 0, 0]] },
    },
  },

  ladderSlide: {
    duration: 0.4,
    loop: true,
    bones: {
      chest: { rot: [[0, 0.05, 0, 0], [0.4, 0.05, 0, 0]] },
      leftUpperArm: { rot: [[0, 1.28, 0.12, -0.18], [0.4, 1.28, 0.12, -0.18]] },
      leftForearm: { rot: [[0, 0.96, 0, 0], [0.4, 0.96, 0, 0]] },
      rightUpperArm: { rot: [[0, 1.28, -0.12, 0.18], [0.4, 1.28, -0.12, 0.18]] },
      rightForearm: { rot: [[0, 0.96, 0, 0], [0.4, 0.96, 0, 0]] },
      leftThigh: { rot: [[0, 0.42, 0, -0.1], [0.4, 0.42, 0, -0.1]] },
      leftShin: { rot: [[0, -0.62, 0, 0], [0.4, -0.62, 0, 0]] },
      rightThigh: { rot: [[0, 0.38, 0, 0.1], [0.4, 0.38, 0, 0.1]] },
      rightShin: { rot: [[0, -0.56, 0, 0], [0.4, -0.56, 0, 0]] },
    },
  },

  fenceClimb: {
    duration: 0.76,
    loop: true,
    bones: {
      chest: { rot: [[0, 0.08, -0.05, 0], [0.38, 0.08, 0.05, 0], [0.76, 0.08, -0.05, 0]] },
      leftUpperArm: {
        rot: [
          [0, 1.98, 0.1, -0.08],
          [0.38, 1.42, 0.1, -0.08],
          [0.76, 1.98, 0.1, -0.08],
        ],
      },
      leftForearm: { rot: [[0, 0.56, 0, 0], [0.38, 1.18, 0, 0], [0.76, 0.56, 0, 0]] },
      rightUpperArm: {
        rot: [
          [0, 1.42, -0.1, 0.08],
          [0.38, 1.98, -0.1, 0.08],
          [0.76, 1.42, -0.1, 0.08],
        ],
      },
      rightForearm: { rot: [[0, 1.18, 0, 0], [0.38, 0.56, 0, 0], [0.76, 1.18, 0, 0]] },
      leftThigh: { rot: [[0, 0.88, 0, -0.08], [0.38, 0.2, 0, -0.08], [0.76, 0.88, 0, -0.08]] },
      leftShin: { rot: [[0, -1.32, 0, 0], [0.38, -0.92, 0, 0], [0.76, -1.32, 0, 0]] },
      rightThigh: { rot: [[0, 0.2, 0, 0.08], [0.38, 0.88, 0, 0.08], [0.76, 0.2, 0, 0.08]] },
      rightShin: { rot: [[0, -0.92, 0, 0], [0.38, -1.32, 0, 0], [0.76, -0.92, 0, 0]] },
    },
  },

  collapsed: {
    duration: 1.4,
    loop: true,
    bones: {
      hips: {
        rot: [[0, 0.85, 0, 0.08], [1.4, 0.85, 0, 0.08]],
        posOffset: [[0, 0, -0.73, 0.24], [1.4, 0, -0.73, 0.24]],
      },
      chest: {
        rot: [
          [0, 0.45, 0, 0],
          [0.7, 0.48, 0, 0],
          [1.4, 0.45, 0, 0],
        ],
      },
      leftUpperArm: { rot: [[0, 0.92, 0.14, -0.18], [1.4, 0.92, 0.14, -0.18]] },
      leftForearm: { rot: [[0, 0.86, 0, 0], [1.4, 0.86, 0, 0]] },
      rightUpperArm: { rot: [[0, 0.88, -0.14, 0.18], [1.4, 0.88, -0.14, 0.18]] },
      rightForearm: { rot: [[0, 0.92, 0, 0], [1.4, 0.92, 0, 0]] },
      leftThigh: { rot: [[0, -0.22, 0.16, -0.14], [1.4, -0.22, 0.16, -0.14]] },
      leftShin: { rot: [[0, -0.28, 0, 0], [1.4, -0.28, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, -0.12, 0.12], [1.4, 0.18, -0.12, 0.12]] },
      rightShin: { rot: [[0, -0.55, 0, 0], [1.4, -0.55, 0, 0]] },
    },
  },

  getUp: {
    duration: 0.62,
    loop: false,
    bones: {
      hips: {
        rot: [[0, 0.85, 0, 0.08], [0.62, 0, 0, 0]],
        posOffset: [[0, 0, -0.73, 0.24], [0.62, 0, 0, 0]],
      },
      chest: { rot: [[0, 0.45, 0, 0], [0.31, 0.28, 0, 0], [0.62, 0.04, 0, 0]] },
      leftUpperArm: { rot: [[0, 0.92, 0, -0.14], [0.31, 0.55, 0, -0.1], [0.62, 0, 0, -0.06]] },
      leftForearm: { rot: [[0, 0.88, 0, 0], [0.62, 0.22, 0, 0]] },
      rightUpperArm: { rot: [[0, 0.88, 0, 0.14], [0.31, 0.52, 0, 0.1], [0.62, 0, 0, 0.06]] },
      rightForearm: { rot: [[0, 0.92, 0, 0], [0.62, 0.22, 0, 0]] },
      leftThigh: { rot: [[0, -0.22, 0, -0.14], [0.31, 0.65, 0, -0.06], [0.62, 0.02, 0, -0.02]] },
      leftShin: { rot: [[0, -0.28, 0, 0], [0.31, -0.82, 0, 0], [0.62, -0.04, 0, 0]] },
      rightThigh: { rot: [[0, 0.18, 0, 0.12], [0.31, 0.72, 0, 0.06], [0.62, -0.02, 0, 0.02]] },
      rightShin: { rot: [[0, -0.55, 0, 0], [0.31, -0.85, 0, 0], [0.62, -0.04, 0, 0]] },
    },
  },

  deadSplat: {
    duration: 1.0,
    loop: false,
    bones: {
      hips: {
        rot: [[0, 1.38, 0, 0.16], [1.0, 1.38, 0, 0.16]],
        posOffset: [[0, 0, -0.82, 0.22], [1.0, 0, -0.82, 0.22]],
      },
      chest: { rot: [[0, 0.22, 0.1, 0.08], [1.0, 0.22, 0.1, 0.08]] },
      leftUpperArm: { rot: [[0, 1.15, 0.3, -0.45], [1.0, 1.15, 0.3, -0.45]] },
      leftForearm: { rot: [[0, 0.42, 0, 0], [1.0, 0.42, 0, 0]] },
      rightUpperArm: { rot: [[0, 0.95, -0.35, 0.55], [1.0, 0.95, -0.35, 0.55]] },
      rightForearm: { rot: [[0, 0.62, 0, 0], [1.0, 0.62, 0, 0]] },
      leftThigh: { rot: [[0, -0.18, 0.22, -0.2], [1.0, -0.18, 0.22, -0.2]] },
      leftShin: { rot: [[0, -0.25, 0, 0], [1.0, -0.25, 0, 0]] },
      rightThigh: { rot: [[0, 0.24, -0.18, 0.22], [1.0, 0.24, -0.18, 0.22]] },
      rightShin: { rot: [[0, -0.48, 0, 0], [1.0, -0.48, 0, 0]] },
    },
  },
};

const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();

/**
 * Builds Three.js AnimationClips from the editable keyframe tables, binding optional
 * position offsets relative to each bone's rest position.
 */
export function buildCharacterAnimationClips(
  restBonePositions?: Partial<Record<StandardBoneName, readonly [number, number, number]>>,
  boneNameMap?: Partial<Record<StandardBoneName, string>>,
): Record<CharacterClipName, THREE.AnimationClip> {
  const clips = {} as Record<CharacterClipName, THREE.AnimationClip>;

  for (const clipName of CHARACTER_CLIP_NAMES) {
    const def = CHARACTER_CLIP_DATA[clipName];
    const tracks: THREE.KeyframeTrack[] = [];

    for (const [boneKey, trackData] of Object.entries(def.bones) as [
      StandardBoneName,
      BoneTrackData,
    ][]) {
      const targetName = boneNameMap?.[boneKey] ?? boneKey;
      if (trackData.rot && trackData.rot.length > 0) {
        const times: number[] = [];
        const values: number[] = [];
        for (const [t, rx, ry, rz] of trackData.rot) {
          times.push(t);
          _tmpEuler.set(rx, ry, rz, 'YXZ');
          _tmpQuat.setFromEuler(_tmpEuler);
          values.push(_tmpQuat.x, _tmpQuat.y, _tmpQuat.z, _tmpQuat.w);
        }
        tracks.push(
          new THREE.QuaternionKeyframeTrack(
            `${targetName}.quaternion`,
            times,
            values,
          ),
        );
      }
      if (trackData.posOffset && trackData.posOffset.length > 0) {
        const rest = restBonePositions?.[boneKey] ?? [0, 0, 0];
        const times: number[] = [];
        const values: number[] = [];
        for (const [t, dx, dy, dz] of trackData.posOffset) {
          times.push(t);
          values.push(rest[0] + dx, rest[1] + dy, rest[2] + dz);
        }
        tracks.push(
          new THREE.VectorKeyframeTrack(
            `${targetName}.position`,
            times,
            values,
          ),
        );
      }
    }

    clips[clipName] = new THREE.AnimationClip(clipName, def.duration, tracks);
  }

  return clips;
}

/**
 * Pure AnimationMixer state selector mapping gameplay simulation states to clip names.
 */
export function mapMovementStateToClip(
  moveState: MovementState,
  horizSpeed: number,
  sprintBlend: number,
  vy: number,
): CharacterClipName {
  switch (moveState) {
    case 'dead_splat':
      return 'deadSplat';
    case 'collapsed':
      return 'collapsed';
    case 'getting_up':
      return 'getUp';
    case 'rolling':
      return 'roll';
    case 'vaulting':
    case 'fenceSwingOver':
      return 'vault';
    case 'mantling':
      return 'mantle';
    case 'hanging':
      return horizSpeed > 0.12 ? 'shimmy' : 'hang';
    case 'pipeClimbing':
    case 'pipeSliding':
      return 'pipeClimb';
    case 'ladderClimbing':
      return 'ladderClimb';
    case 'ladderSliding':
      return 'ladderSlide';
    case 'fenceClimbing':
      return 'fenceClimb';
    case 'sliding':
      return 'land';
    case 'crouching':
      return horizSpeed > 0.14 ? 'crouchWalk' : 'crouchIdle';
    case 'airborne':
      return vy > 1.2 ? 'jump' : 'fall';
    case 'grounded':
    default:
      if (horizSpeed < 0.16) return 'idle';
      if (sprintBlend > 0.58) return 'sprint';
      if (horizSpeed > 4.1) return 'run';
      return 'walk';
  }
}
