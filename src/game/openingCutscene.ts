import * as THREE from 'three';
import {
  applyRagdollPoseToBones,
  simulateRagdollDrop,
  type RagdollDropConfig,
  type RagdollDropTimeline,
  type RagdollSample,
} from './characterRig';
import { applyFingerCurlToBones } from './eliasModel';
import {
  buildHumanoidSkinnedRig,
  HumanoidAnimationController,
  type HumanoidRigHandles,
  type HumanoidVariant,
} from './humanoidRig';
import {
  applyPs2HelicopterDoorOpen,
  createPs2HelicopterInstance,
  loadPs2HelicopterAsset,
  stepPs2HelicopterRotors,
  type Ps2HelicopterInstance,
} from './ps2HelicopterModel';
import type { ExtractionSpawnVariant } from './types';
import act1DropSceneJson from '../director/scenes/act1_scene1_drop.scene.json';
import { directorSceneToCinematicDef } from '../director/sceneSerializer';
import type { DirectorScene } from '../director/types';

export interface CutsceneShot {
  px: number;
  py: number;
  pz: number;
  target: 'cabin' | 'heli' | 'elias';
  tx?: number;
  ty?: number;
  tz?: number;
  fovOffset?: number;
  shake?: number;
}

export interface CinematicShotDef extends CutsceneShot {
  start: number;
  end: number;
  driftX?: number;
  driftZ?: number;
  pushZ?: number;
}

export type ShotSpec = CinematicShotDef;

export interface CinematicSubtitleDef {
  start: number;
  end: number;
  speaker?: string;
  text: string;
}

export interface CinematicTitleCardDef {
  start: number;
  end: number;
  eyebrow: string;
  title: string;
  subtitle: string;
}

export interface CinematicMissionStampDef {
  start: number;
  end: number;
  header: string;
  lines: [string, string, string];
}

export interface CinematicWeatherKey {
  t: number;
  timeOfDay: number;
  cloudFullness: number;
  rainIntensity: number;
}

export interface CinematicAudioCue {
  t: number;
  type: 'radio_squelch' | 'deck_impact' | 'pack_thud' | 'cabin_hit';
}

export interface CinematicRagdollTrack {
  startTime: number;
  endTime: number;
  /** Optional post-landing walk-out after recovery before handover */
  walkEndTime?: number;
  config: RagdollDropConfig;
}

export interface CinematicSceneDef {
  id: string;
  duration: number;
  cabinEndTime: number;
  heliExitTime: number;
  sackOffTime: number;
  hasHeli?: boolean;
  initialYaw?: number;
  dropOrigin: { x: number; y: number; z: number };
  packStart: { x: number; y: number; z: number };
  packEnd: { x: number; y: number; z: number };
  packWindow: { start: number; duration: number };
  ragdollDrop?: CinematicRagdollTrack;
  shots: CinematicShotDef[];
  lookKeys: number[][];
  heliKeys: number[][];
  timeScaleKeys: number[][];
  weatherKeys: CinematicWeatherKey[];
  subtitles: CinematicSubtitleDef[];
  titleCards: CinematicTitleCardDef[];
  missionStamps: CinematicMissionStampDef[];
  audioCues: CinematicAudioCue[];
}

export interface CutsceneFrame {
  sceneId: string;
  t: number;
  timeScale: number;
  yaw: number;
  pitch: number;
  roll: number;
  fovOffset: number;
  fov: number;
  fade: number;
  bars: number;
  hands: boolean;
  walk: boolean;
  sack: boolean;
  speaker: string;
  sub: string;
  subA: number;
  subElapsed: number;
  subDuration: number;
  titleA: number;
  titleEyebrow: string;
  titleMain: string;
  titleSub: string;
  missionA: number;
  missionHeader: string;
  missionLines: [string, string, string];
  shot: CutsceneShot | null;
  cameraPos: { x: number; y: number; z: number };
  ragdoll: RagdollSample | null;
  weather: {
    timeOfDay: number;
    cloudFullness: number;
    rainIntensity: number;
    lightningFlash?: number;
  };
  heli: {
    visible: boolean;
    x: number;
    y: number;
    z: number;
    yaw: number;
    roll: number;
    pitch: number;
  };
  pack: {
    visible: boolean;
    x: number;
    y: number;
    z: number;
    spin: number;
  };
}

export interface CutsceneHumanRig {
  group: THREE.Group;
  skinnedRig: HumanoidRigHandles;
  anim: HumanoidAnimationController;
  hips: THREE.Bone;
  chestGroup: THREE.Bone;
  headGroup: THREE.Bone;
  leftArm: THREE.Bone;
  leftForearm: THREE.Bone;
  rightArm: THREE.Bone;
  rightForearm: THREE.Bone;
  leftLeg: THREE.Bone;
  leftKnee: THREE.Bone;
  rightLeg: THREE.Bone;
  rightKnee: THREE.Bone;
}

export interface CutscenePropsRig {
  root: THREE.Group;
  heli: THREE.Group;
  proceduralExterior: THREE.Group;
  cabin: THREE.Group;
  ps2HeliRig: Ps2HelicopterInstance | null;
  door: THREE.Mesh;
  doorLight: THREE.PointLight;
  cabinLight: THREE.PointLight;
  rotor: THREE.Group;
  tailRotor: THREE.Group;
  searchBeam: THREE.Mesh;
  searchSpot: THREE.SpotLight;
  washRing: THREE.Mesh;
  washMat: THREE.MeshBasicMaterial;
  strobeMat: THREE.MeshBasicMaterial;
  elias: THREE.Group;
  guardL: THREE.Group;
  guardR: THREE.Group;
  eliasRig: CutsceneHumanRig;
  dropEliasRig: CutsceneHumanRig;
  guardLRig: CutsceneHumanRig;
  guardRRig: CutsceneHumanRig;
  pilotRig: CutsceneHumanRig;
  sack: THREE.Mesh;
  pack: THREE.Group;
  look: THREE.Vector3;
  hide: () => void;
  disposables: { dispose: () => void }[];
}

export const DROP_PLATFORM_Y = 15.0;
export const HELI_CABIN_END_TIME = 4.4;
export const HELI_EXIT_TIME = 53.0;
export const SACK_OFF_TIME = 54.7;
export const CUTSCENE_TOTAL_DURATION = 79.5;
export const ELIAS_DROP_POS = { x: 2.65, y: DROP_PLATFORM_Y, z: 12.5 };

export const ACT1_SCENE1_DROP: CinematicSceneDef = directorSceneToCinematicDef(
  act1DropSceneJson as unknown as DirectorScene,
);

// Short skippable CoD-style insertion intros for Runner Extraction Mode (6.8s)
export const EXTRACTION_HELI_INTRO: CinematicSceneDef = {
  id: 'extraction_heli_intro',
  duration: 6.8,
  cabinEndTime: 0.0,
  heliExitTime: 4.1,
  sackOffTime: 4.1,
  hasHeli: true,
  initialYaw: 0,
  dropOrigin: ELIAS_DROP_POS,
  packStart: { x: 2.52, y: DROP_PLATFORM_Y + 3.4, z: 12.8 },
  packEnd: { x: 1.55, y: DROP_PLATFORM_Y + 0.15, z: 11.8 },
  packWindow: { start: 2.35, duration: 0.9 },
  ragdollDrop: {
    startTime: 0.35,
    endTime: 4.1,
    config: {
      startPos: { x: 2.52, y: DROP_PLATFORM_Y + 3.45, z: 13.0 },
      startVel: { x: 1.65, y: -0.75, z: -0.6 },
      targetLandPos: ELIAS_DROP_POS,
      groundY: DROP_PLATFORM_Y,
      duration: 3.75,
      recoveryStartLocal: 1.95,
      finalYaw: Math.PI,
      seed: 4.1,
    },
  },
  shots: [
    {
      start: 0.0,
      end: 1.25,
      px: 7.4,
      py: DROP_PLATFORM_Y + 4.9,
      pz: 18.4,
      driftX: -0.22,
      driftZ: -0.25,
      target: 'elias',
      fovOffset: -3,
      shake: 0.014,
    },
    {
      start: 1.25,
      end: 3.2,
      px: 5.5,
      py: DROP_PLATFORM_Y + 2.2,
      pz: 15.8,
      driftX: -0.06,
      driftZ: -0.08,
      target: 'elias',
      fovOffset: -4,
      shake: 0.016,
    },
    {
      start: 3.2,
      end: 4.1,
      px: 4.0,
      py: DROP_PLATFORM_Y + 1.4,
      pz: 14.0,
      target: 'heli',
      fovOffset: -1,
      shake: 0.012,
    },
  ],
  lookKeys: [
    [0.0, 0.0, -0.22, 0.0, -3.0, 0.25],
    [0.35, 0.0, -0.2, 0.0, -3.0, 0.0],
    [4.1, 0.0, -0.28, 0.04, -4.0, 0.0],
    [5.2, 0.0, -0.08, 0.0, -1.0, 0.0],
    [6.8, 0.0, 0.0, 0.0, 0.0, 0.0],
  ],
  heliKeys: [
    [0.0, 1.15, DROP_PLATFORM_Y + 4.2, 13.6, 0.0, 0.05, 0.02],
    [0.85, 1.15, DROP_PLATFORM_Y + 4.0, 12.6, 0.0, 0.05, 0.0],
    [2.8, 1.15, DROP_PLATFORM_Y + 4.2, 12.6, 0.0, 0.04, 0.0],
    [4.1, -9.5, DROP_PLATFORM_Y + 13.5, -16.0, 0.65, 0.25, -0.08],
    [6.8, -24.0, DROP_PLATFORM_Y + 26.0, -36.0, 1.1, 0.35, -0.1],
  ],
  timeScaleKeys: [
    [0.0, 1.0],
    [0.65, 0.68],
    [1.45, 0.72],
    [1.95, 1.0],
    [6.8, 1.0],
  ],
  weatherKeys: [
    { t: 0.0, timeOfDay: 4.96, cloudFullness: 0.54, rainIntensity: 0.04 },
    { t: 6.8, timeOfDay: 5.0, cloudFullness: 0.48, rainIntensity: 0.02 },
  ],
  subtitles: [
    {
      start: 0.15,
      end: 6.1,
      speaker: 'DISPATCH',
      text: '“Hot drop confirmed. Twenty minutes to detonation — hit five grand and make evac.”',
    },
  ],
  titleCards: [],
  missionStamps: [],
  audioCues: [
    { t: 0.15, type: 'radio_squelch' },
    { t: 1.25, type: 'deck_impact' },
    { t: 3.1, type: 'pack_thud' },
  ],
};

export const EXTRACTION_TRUCK_INTRO: CinematicSceneDef = {
  id: 'extraction_truck_intro',
  duration: 6.8,
  cabinEndTime: 0.0,
  heliExitTime: 4.1,
  sackOffTime: 4.1,
  hasHeli: false,
  initialYaw: 0.15,
  dropOrigin: { x: -3.2, y: 0.0, z: 10.6 },
  packStart: { x: -3.2, y: 1.15, z: 11.4 },
  packEnd: { x: -3.2, y: 1.15, z: 11.4 },
  packWindow: { start: 99, duration: 1 },
  ragdollDrop: {
    startTime: 0.1,
    endTime: 4.1,
    config: {
      // Hop off rotated armored truck open rear tailgate (z=11.30) onto wet courtyard asphalt
      startPos: { x: -3.2, y: 1.05, z: 11.28 },
      startVel: { x: -0.1, y: 0.9, z: -1.45 },
      targetLandPos: { x: -3.2, y: 0.0, z: 10.6 },
      groundY: 0.0,
      duration: 4.0,
      recoveryStartLocal: 1.35,
      finalYaw: 0.15,
      seed: 6.4,
    },
  },
  shots: [
    {
      start: 0.0,
      end: 4.1,
      px: -0.25,
      py: 1.65,
      pz: 7.1,
      driftX: -0.12,
      driftZ: 0.08,
      target: 'elias',
      fovOffset: -4,
      shake: 0.008,
    },
  ],
  lookKeys: [
    [0.0, 0.15, -0.18, 0.0, -3.0, 0.25],
    [0.35, 0.15, -0.16, 0.0, -3.0, 0.0],
    [4.1, 0.15, -0.14, 0.02, -3.0, 0.0],
    [5.2, 0.15, -0.05, 0.0, -1.0, 0.0],
    [6.8, 0.15, 0.0, 0.0, 0.0, 0.0],
  ],
  heliKeys: [
    [0.0, -40, 60, 60, 0, 0, 0],
    [6.8, -40, 60, 60, 0, 0, 0],
  ],
  timeScaleKeys: [
    [0.0, 1.0],
    [6.8, 1.0],
  ],
  weatherKeys: [
    { t: 0.0, timeOfDay: 4.96, cloudFullness: 0.54, rainIntensity: 0.04 },
    { t: 6.8, timeOfDay: 5.0, cloudFullness: 0.48, rainIntensity: 0.02 },
  ],
  subtitles: [
    {
      start: 0.15,
      end: 6.1,
      speaker: 'DISPATCH',
      text: '“Tailgate is down. Twenty minutes until strike — fill your pack and get out.”',
    },
  ],
  titleCards: [],
  missionStamps: [],
  audioCues: [
    { t: 0.15, type: 'radio_squelch' },
    { t: 1.05, type: 'deck_impact' },
  ],
};

export function createExtractionIntroScene(
  variant: ExtractionSpawnVariant,
): CinematicSceneDef {
  return variant === 'heli_drop' ? EXTRACTION_HELI_INTRO : EXTRACTION_TRUCK_INTRO;
}

// Backwards-compatible exports for existing callers/tests
export const HELI_KEYS = ACT1_SCENE1_DROP.heliKeys;

const smoothstep01 = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function bellFade(t: number, start: number, end: number): number {
  const inDur = start <= 0.05 ? 0.18 : 0.6;
  return clamp01((t - start) / inDur) * (1 - clamp01((t - (end - 0.6)) / 0.6));
}

function subtitleContainerFade(t: number, start: number, end: number): number {
  const span = Math.max(0.2, end - start);
  const inDur = Math.min(0.16, span * 0.25);
  const outDur = Math.min(0.42, span * 0.3);
  return clamp01((t - start) / inDur) * (1 - clamp01((t - (end - outDur)) / outDur));
}

export interface SubtitleWordState {
  word: string;
  trailingSpace: string;
  startTime: number;
  reveal: number;
  justSpoken: number;
}

/**
 * Computes natural, conversational word-by-word reveal states for a spoken subtitle.
 * Paces words by syllable/letter length and adds realistic pauses at commas, dashes,
 * ellipses, and sentence-ending punctuation while keeping a clear reading hold at the end.
 */
export function computeSubtitleWords(
  text: string,
  elapsed: number,
  duration: number,
): SubtitleWordState[] {
  const tokens: { word: string; trailingSpace: string }[] = [];
  const regex = /(\S+)(\s*)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    tokens.push({ word: match[1], trailingSpace: match[2] });
  }
  if (tokens.length === 0) return [];

  const safeDur = Math.max(0.2, duration);
  const steps: { start: number; dur: number }[] = [];
  let cursor = 0.06;

  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i].word;
    const clean = w.replace(/[^a-zA-Z0-9]/g, '');
    const isLast = i === tokens.length - 1;

    // Hesitation pause when a line begins with "..."
    if (i === 0 && /^\W*\.\.\./.test(w)) {
      cursor += 0.26;
    }

    const baseSpeak =
      clean.length === 0
        ? 0.09
        : (0.145 + Math.min(clean.length, 11) * 0.028) *
          (clean.length <= 2 ? 0.82 : 1.0);

    let pauseAfter = 0;
    if (!isLast) {
      if (/\.\.\./.test(w)) pauseAfter = 0.36;
      else if (/[.?!][”"']*$/.test(w)) pauseAfter = 0.34;
      else if (/[,;:][”"']*$/.test(w)) pauseAfter = 0.2;
      else if (/—[”"']*$/.test(w)) pauseAfter = 0.24;
    }

    steps.push({ start: cursor, dur: baseSpeak });
    cursor += baseSpeak + pauseAfter;
  }

  const rawEnd = cursor;
  const minHold = Math.min(0.95, safeDur * 0.32);
  const maxSpeakWindow = Math.max(0.25, safeDur - minHold);
  const scale = rawEnd > maxSpeakWindow ? maxSpeakWindow / rawEnd : 1.0;

  return tokens.map((tok, i) => {
    const startTime = steps[i].start * scale;
    const fadeIn = Math.max(0.11, Math.min(0.17, steps[i].dur * scale * 0.72));
    const dt = elapsed - startTime;
    const reveal = smoothstep01(clamp01(dt / fadeIn));
    const justSpoken =
      dt >= 0 && dt <= 0.26 ? 1 - smoothstep01(clamp01(dt / 0.26)) : 0;
    return {
      word: tok.word,
      trailingSpace: tok.trailingSpace,
      startTime,
      reveal,
      justSpoken,
    };
  });
}

function sampleKeys(keys: number[][], t: number, dim: number): number[] {
  let idx = 0;
  while (idx < keys.length - 2 && t > keys[idx + 1][0]) idx++;
  const a = keys[idx];
  const b = keys[idx + 1];
  const u = smoothstep01(clamp01((t - a[0]) / Math.max(0.001, b[0] - a[0])));
  return Array.from({ length: dim }, (_, j) => a[j + 1] + (b[j + 1] - a[j + 1]) * u);
}

function sampleWeatherKeys(
  keys: CinematicWeatherKey[],
  t: number,
): { timeOfDay: number; cloudFullness: number; rainIntensity: number } {
  if (keys.length === 0) {
    return { timeOfDay: 5.0, cloudFullness: 0.45, rainIntensity: 0 };
  }
  let idx = 0;
  while (idx < keys.length - 2 && t > keys[idx + 1].t) idx++;
  const a = keys[idx];
  const b = keys[Math.min(keys.length - 1, idx + 1)];
  const u =
    a === b ? 0 : smoothstep01(clamp01((t - a.t) / Math.max(0.001, b.t - a.t)));
  return {
    timeOfDay: a.timeOfDay + (b.timeOfDay - a.timeOfDay) * u,
    cloudFullness: a.cloudFullness + (b.cloudFullness - a.cloudFullness) * u,
    rainIntensity: a.rainIntensity + (b.rainIntensity - a.rainIntensity) * u,
  };
}

class RotorAudioEngine {
  private ctx: AudioContext | null = null;
  private lfo: OscillatorNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private turbine: OscillatorNode | null = null;
  private lp: BiquadFilterNode | null = null;
  private rotorGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private masterVol = 0.78;
  private triggeredCueIdx = new Set<number>();

  public start(muted: boolean, masterVol: number): void {
    this.stop();
    this.muted = muted;
    this.masterVol = masterVol;
    this.triggeredCueIdx.clear();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ctx.resume().catch(() => {});
      this.ctx = ctx;

      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 500;

      const bladeGain = ctx.createGain();
      bladeGain.gain.value = 0.5;

      const lfo = ctx.createOscillator();
      lfo.type = 'sawtooth';
      lfo.frequency.value = 13;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.45;
      lfo.connect(lfoDepth);
      lfoDepth.connect(bladeGain.gain);

      const turbine = ctx.createOscillator();
      turbine.frequency.value = 46;
      const tGain = ctx.createGain();
      tGain.gain.value = 0.3;
      turbine.connect(tGain);

      const rotorGain = ctx.createGain();
      rotorGain.gain.value = 0;

      const master = ctx.createGain();
      master.gain.value = muted ? 0 : Math.min(0.75, masterVol * 0.8);

      src.connect(lp);
      lp.connect(bladeGain);
      bladeGain.connect(rotorGain);
      tGain.connect(rotorGain);
      rotorGain.connect(master);
      master.connect(ctx.destination);

      src.start();
      lfo.start();
      turbine.start();

      this.src = src;
      this.lfo = lfo;
      this.turbine = turbine;
      this.lp = lp;
      this.rotorGain = rotorGain;
      this.masterGain = master;
    } catch {
      // Ignore WebAudio blocks
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : Math.min(0.75, this.masterVol * 0.8),
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public setMasterVolume(vol: number): void {
    this.masterVol = vol;
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(
        Math.min(0.75, vol * 0.8),
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  private playRadioSquelch(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.065);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore
    }
  }

  private playDeckImpact(heavy: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(heavy ? 115 : 150, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 34 : 48, now + 0.22);
      gain.gain.setValueAtTime(heavy ? 0.45 : 0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.27);
    } catch {
      // Ignore
    }
  }

  public update(
    t: number,
    frame: CutsceneFrame,
    sceneDef: CinematicSceneDef,
  ): void {
    if (!this.ctx || !this.rotorGain || !this.lp || !this.lfo) return;

    sceneDef.audioCues.forEach((cue, idx) => {
      if (t >= cue.t && !this.triggeredCueIdx.has(idx)) {
        this.triggeredCueIdx.add(idx);
        if (cue.type === 'radio_squelch') this.playRadioSquelch();
        else if (cue.type === 'cabin_hit') this.playDeckImpact(false);
        else if (cue.type === 'deck_impact') this.playDeckImpact(true);
        else if (cue.type === 'pack_thud') this.playDeckImpact(false);
      }
    });

    const hasHeli = sceneDef.hasHeli !== false;
    if (!hasHeli) {
      this.rotorGain.gain.value = 0;
      return;
    }

    const h = frame.heli;
    const dist = Math.hypot(
      frame.cameraPos.x - h.x,
      frame.cameraPos.y - h.y,
      frame.cameraPos.z - h.z,
    );
    const inCabin =
      t < sceneDef.cabinEndTime || (frame.shot?.target === 'cabin');
    const amp = inCabin
      ? 0.55
      : (1 - clamp01(dist / 75)) *
        0.85 *
        (t < sceneDef.heliExitTime ? 1 : 1 - clamp01((t - sceneDef.heliExitTime) / 4));
    const cutoff = frame.shot?.target === 'cabin' ? 0.05 : t < sceneDef.cabinEndTime ? 0 : 1;

    this.lfo.frequency.value = (13 - 4 * clamp01((t - 20) / 12)) * frame.timeScale;
    this.rotorGain.gain.value = Math.max(0, amp);
    this.lp.frequency.value = 400 + cutoff * 1900;
  }

  public stop(): void {
    try {
      this.src?.stop();
      this.lfo?.stop();
      this.turbine?.stop();
    } catch {
      // Already stopped
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.src = null;
      this.lfo = null;
      this.turbine = null;
      this.lp = null;
      this.rotorGain = null;
      this.masterGain = null;
    }
  }
}

/**
 * Reusable Call-of-Duty-style data-driven campaign director.
 * Supports multi-camera cuts, slow-mo timeScale keyframes, weather/time-of-day tracks,
 * speaker subtitles, title cards, mission stamps, audio cues, skip(), and replay().
 */
export class CinematicDirector {
  public sceneDef: CinematicSceneDef;
  public active = false;
  public t = 0;
  public needsPlace = false;
  public rotorAudio = new RotorAudioEngine();
  public frame: CutsceneFrame;
  private ragdollTimeline: RagdollDropTimeline | null = null;
  private lastMuted = false;
  private lastMasterVol = 0.78;

  constructor(sceneDef: CinematicSceneDef = ACT1_SCENE1_DROP) {
    this.sceneDef = sceneDef;
    this.ragdollTimeline = sceneDef.ragdollDrop
      ? simulateRagdollDrop(sceneDef.ragdollDrop.config)
      : null;
    this.frame = this.sample(0, 60);
  }

  public setScene(sceneDef: CinematicSceneDef): void {
    this.sceneDef = sceneDef;
    this.ragdollTimeline = sceneDef.ragdollDrop
      ? simulateRagdollDrop(sceneDef.ragdollDrop.config)
      : null;
  }

  public start(muted: boolean, masterVol: number, sceneDef?: CinematicSceneDef): void {
    if (sceneDef) {
      this.setScene(sceneDef);
    }
    this.lastMuted = muted;
    this.lastMasterVol = masterVol;
    this.t = 0;
    this.active = true;
    this.needsPlace = true;
    this.frame = this.sample(0, 60);
    this.rotorAudio.start(muted, masterVol);
  }

  public replay(): void {
    this.start(this.lastMuted, this.lastMasterVol);
  }

  public skip(): void {
    this.active = false;
    this.needsPlace = false;
    this.rotorAudio.stop();
  }

  public sample(t: number, baseFov = 60): CutsceneFrame {
    const def = this.sceneDef;
    const clampedT = Math.max(0, Math.min(def.duration, t));
    const look = sampleKeys(def.lookKeys, clampedT, 5);
    const tsArr = sampleKeys(def.timeScaleKeys, clampedT, 1);
    const timeScale = tsArr[0] ?? 1.0;
    const hasCabin = def.cabinEndTime > 0.01;
    const hasHeli = def.hasHeli !== false;

    const inHeliOrExt =
      clampedT >= def.cabinEndTime && clampedT < def.heliExitTime;
    const fade = hasCabin
      ? clampedT < 0.4
        ? 0.96 - 0.16 * (clampedT / 0.4)
        : clampedT < 4.2
          ? 0.8
          : clampedT < 5.0
            ? 0.8 * (1 - smoothstep01((clampedT - 4.2) / 0.8))
            : inHeliOrExt
              ? 0
              : look[4]
      : look[4];

    const h = sampleKeys(def.heliKeys, clampedT, 6);
    const activeShotDef = inHeliOrExt
      ? def.shots.find((s) => clampedT >= s.start && clampedT < s.end) ??
        def.shots[def.shots.length - 1] ??
        null
      : null;

    let shot: CutsceneShot | null = null;
    let fovOffset = look[3];

    if (activeShotDef) {
      const localDt = clampedT - activeShotDef.start;
      const shakeAmp = activeShotDef.shake ?? 0;
      const shakeOffsetX = Math.sin(clampedT * 19.3) * shakeAmp;
      const shakeOffsetY = Math.cos(clampedT * 23.7) * shakeAmp * 0.7;
      shot = {
        px: activeShotDef.px + (activeShotDef.driftX ?? 0) * localDt + shakeOffsetX,
        py: activeShotDef.py + shakeOffsetY,
        pz:
          activeShotDef.pz +
          (activeShotDef.pushZ ?? 0) * localDt +
          (activeShotDef.driftZ ?? 0) * localDt,
        target: activeShotDef.target,
        tx: activeShotDef.tx,
        ty: activeShotDef.ty,
        tz: activeShotDef.tz,
        fovOffset: activeShotDef.fovOffset,
        shake: activeShotDef.shake,
      };
      if (activeShotDef.fovOffset !== undefined) {
        fovOffset = activeShotDef.fovOffset;
      }
    }

    // Wakeup first-person walk steps Elias subtly forward toward platform lip (or forward from spawn)
    const walkStart = def.sackOffTime + (hasCabin ? 1.2 : 0.1);
    const walkSpan = hasCabin ? 13.0 : Math.max(0.8, def.duration - walkStart);
    const walkProgress = clamp01((clampedT - walkStart) / walkSpan);
    const walkScale = hasCabin ? 1.0 : 0.35;
    const initYaw = def.initialYaw ?? 0;
    const fpX = def.dropOrigin.x - Math.sin(initYaw) * walkProgress * 0.72 * walkScale - (hasCabin ? walkProgress * 0.42 : 0);
    const fpZ = def.dropOrigin.z - Math.cos(initYaw) * walkProgress * 0.72 * walkScale;
    const fpY = def.dropOrigin.y + 1.58;

    const cameraPos = shot
      ? shot.target === 'cabin'
        ? { x: h[0] + shot.px, y: h[1] + shot.py, z: h[2] + shot.pz }
        : { x: shot.px, y: shot.py, z: shot.pz }
      : { x: fpX, y: fpY, z: fpZ };

    // Sample ragdoll simulation when active
    let ragdoll: RagdollSample | null = null;
    if (
      this.ragdollTimeline &&
      def.ragdollDrop &&
      clampedT >= def.ragdollDrop.startTime &&
      clampedT < def.ragdollDrop.endTime
    ) {
      ragdoll = this.ragdollTimeline.sampleAt(clampedT - def.ragdollDrop.startTime);
    }

    // Ballistic gravity drop + small bounce for backpack from open helicopter bay
    const packProgress = clamp01(
      (clampedT - def.packWindow.start) / Math.max(0.1, def.packWindow.duration),
    );
    const dropFrac = Math.min(1, packProgress / 0.84);
    const gravityFrac = dropFrac * dropFrac;
    const bounceOffset =
      packProgress > 0.84
        ? Math.sin(((packProgress - 0.84) / 0.16) * Math.PI) * 0.16
        : 0;
    const packY =
      def.packStart.y +
      (def.packEnd.y - def.packStart.y) * gravityFrac +
      Math.sin(dropFrac * Math.PI) * 0.22 +
      bounceOffset;

    const barsFadeOutStart = Math.max(def.duration * 0.6, def.duration - (hasCabin ? 2.6 : 1.1));
    const bars =
      smoothstep01(clamp01(clampedT / (hasCabin ? 1.2 : 0.35))) *
      (1 - smoothstep01(clamp01((clampedT - barsFadeOutStart) / (hasCabin ? 2.5 : 1.0))));

    const activeTitle = def.titleCards.find(
      (tc) => clampedT >= tc.start && clampedT <= tc.end,
    );
    const activeStamp = def.missionStamps.find(
      (ms) => clampedT >= ms.start && clampedT <= ms.end,
    );
    const activeSub = def.subtitles.find(
      (sb) => clampedT >= sb.start && clampedT <= sb.end,
    );
    const weather = sampleWeatherKeys(def.weatherKeys, clampedT);

    const ragStart = def.ragdollDrop?.startTime ?? 39.45;
    return {
      sceneId: def.id,
      t: clampedT,
      timeScale,
      yaw: look[0],
      pitch: look[1],
      roll: look[2],
      fovOffset,
      fov: baseFov + fovOffset,
      fade: clamp01(fade),
      bars,
      hands: clampedT > def.sackOffTime,
      walk: clampedT >= ragStart && clampedT <= ragStart + 1.9,
      sack: hasCabin && clampedT >= ragStart && clampedT < def.sackOffTime,
      speaker: activeSub?.speaker ?? '',
      sub: activeSub ? activeSub.text : '',
      subA: activeSub ? subtitleContainerFade(clampedT, activeSub.start, activeSub.end) : 0,
      subElapsed: activeSub ? Math.max(0, clampedT - activeSub.start) : 0,
      subDuration: activeSub ? Math.max(0.2, activeSub.end - activeSub.start) : 0,
      titleA: activeTitle
        ? bellFade(clampedT, activeTitle.start, activeTitle.end)
        : 0,
      titleEyebrow: activeTitle?.eyebrow ?? 'Act One',
      titleMain: activeTitle?.title ?? 'The Drop',
      titleSub: activeTitle?.subtitle ?? 'Grey Veil Sector · 2048',
      missionA: activeStamp
        ? bellFade(clampedT, activeStamp.start, activeStamp.end)
        : 0,
      missionHeader: activeStamp?.header ?? '',
      missionLines: activeStamp?.lines ?? ['', '', ''],
      shot,
      cameraPos,
      ragdoll,
      weather,
      heli: {
        visible: hasHeli && clampedT < def.heliExitTime + 0.4,
        x: h[0],
        y: h[1],
        z: h[2],
        yaw: h[3],
        roll: h[4],
        pitch: h[5],
      },
      pack: {
        visible: clampedT >= def.packWindow.start && def.packWindow.start < def.duration,
        x: def.packStart.x + (def.packEnd.x - def.packStart.x) * dropFrac,
        y: packY,
        z: def.packStart.z + (def.packEnd.z - def.packStart.z) * dropFrac,
        spin: packProgress * 8.5,
      },
    };
  }

  public step(rawDt: number, baseFov = 60): CutsceneFrame | null {
    if (!this.active) return null;
    const clampedDt = Math.min(Math.max(rawDt, 0.001), 0.12);
    const curScale = sampleKeys(this.sceneDef.timeScaleKeys, this.t, 1)[0] ?? 1.0;
    this.t += clampedDt * curScale;

    if (this.t >= this.sceneDef.duration) {
      this.skip();
      return null;
    }

    const t = Math.min(this.t, this.sceneDef.duration);
    this.frame = this.sample(t, baseFov);
    this.rotorAudio.update(t, this.frame, this.sceneDef);
    return this.frame;
  }
}

export class OpeningCutsceneController extends CinematicDirector {
  constructor() {
    super(ACT1_SCENE1_DROP);
  }
}

/**
 * Helper: Creates an extruded swept aerodynamic airfoil/stabilizer shape without box silhouettes.
 */
function createSweptFinGeometry(
  rootChord: number,
  tipChord: number,
  span: number,
  sweep: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -rootChord * 0.5);
  shape.lineTo(0, rootChord * 0.5);
  shape.lineTo(span, sweep + tipChord * 0.5);
  shape.lineTo(span, sweep - tipChord * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.25,
    bevelSize: thickness * 0.25,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

/**
 * Helper: Applies baked PS2 vertical/radial vertex color shading to faceted low-poly geometry.
 */
function applyPs2VertexShading(
  geo: THREE.BufferGeometry,
  topHex: number,
  botHex: number,
  jitterAmt = 0.05,
): void {
  geo.computeBoundingBox();
  const pos = geo.attributes.position;
  if (!pos) return;
  const minY = geo.boundingBox ? geo.boundingBox.min.y : -1;
  const spanY = Math.max(0.001, (geo.boundingBox ? geo.boundingBox.max.y : 1) - minY);
  const cTop = new THREE.Color(topHex);
  const cBot = new THREE.Color(botHex);
  const cTmp = new THREE.Color();
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y - minY) / spanY));
    cTmp.copy(cBot).lerp(cTop, t);
    const n = (Math.sin(i * 12.9898 + pos.getX(i) * 31.7) * 43758.5453) % 1;
    const j = 1 + (Math.abs(n) - 0.5) * jitterAmt;
    colors[i * 3] = Math.min(1, cTmp.r * j);
    colors[i * 3 + 1] = Math.min(1, cTmp.g * j);
    colors[i * 3 + 2] = Math.min(1, cTmp.b * j);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function createPs2MiniTexture(
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void,
  size = 64,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds sculpted low-poly PS2 meshes facing -Z (matching UH-44 flight path)
 * using faceted triangle geometry, vertex colors, and crisp small canvas textures.
 */
export function buildCutsceneProps(scene: THREE.Scene): CutscenePropsRig {
  const disposables: { dispose: () => void }[] = [];
  const root = new THREE.Group();
  root.visible = true;
  scene.add(root);

  const hullTex = createPs2MiniTexture((ctx, s) => {
    ctx.fillStyle = '#adb4bc';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(28, 34, 42, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, s - 1, s - 1);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.5);
    ctx.lineTo(s, s * 0.5);
    ctx.moveTo(s * 0.5, 0);
    ctx.lineTo(s * 0.5, s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(32, 38, 45, 0.72)';
    for (let y = 4; y < s; y += 16) {
      for (let x = 4; x < s; x += 16) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });
  const clothTex = createPs2MiniTexture((ctx, s) => {
    ctx.fillStyle = '#c2bab0';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(40,35,28,0.18)' : 'rgba(255,250,240,0.08)';
      ctx.fillRect(0, y, s, 1);
    }
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = 'rgba(35,30,24,0.12)';
      ctx.fillRect(x, 0, 1, s);
    }
  });
  if (hullTex) disposables.push(hullTex);
  if (clothTex) disposables.push(clothTex);

  const hullMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0x707b87 : 0x3b444e,
    map: hullTex ?? null,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.18,
    flatShading: true,
  });
  const hullDoubleMat = new THREE.MeshStandardMaterial({
    color: hullTex ? 0x6c7783 : 0x38414a,
    map: hullTex ?? null,
    vertexColors: true,
    roughness: 0.64,
    metalness: 0.16,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3d444c,
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.24,
    flatShading: true,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x203542,
    roughness: 0.18,
    metalness: 0.35,
    flatShading: true,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x282d32,
    roughness: 0.74,
    metalness: 0.15,
    flatShading: true,
  });
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x32373c,
    roughness: 0.78,
    metalness: 0.12,
    flatShading: true,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: clothTex ? 0x8d8272 : 0x3b352c,
    map: clothTex ?? null,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const guardArmorMat = new THREE.MeshStandardMaterial({
    color: 0x4b514e,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.24,
    flatShading: true,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0x252a2e,
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.34,
    flatShading: true,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x10242c,
    emissive: 0x0a1a20,
    roughness: 0.18,
    metalness: 0.85,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x32373e,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.06,
    flatShading: true,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: clothTex ? 0xbaa88c : 0x8a7a62,
    map: clothTex ?? null,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xc9732b,
    roughness: 0.56,
    metalness: 0.16,
    flatShading: true,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x1a1612,
    emissive: 0x3a2a18,
    roughness: 0.7,
    metalness: 0.2,
  });
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
  const packMat = new THREE.MeshStandardMaterial({
    color: clothTex ? 0x5c6e55 : 0x2e3a2a,
    map: clothTex ?? null,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  });

  disposables.push(
    hullMat,
    hullDoubleMat,
    ironMat,
    glassMat,
    floorMat,
    benchMat,
    jacketMat,
    guardArmorMat,
    helmetMat,
    visorMat,
    pantsMat,
    hoodMat,
    stripeMat,
    doorGlowMat,
    strobeMat,
    packMat,
  );

  const buildSkinnedActor = (
    variant: HumanoidVariant,
    withRifle = false,
  ): CutsceneHumanRig => {
    const skinnedRig = buildHumanoidSkinnedRig({
      variant,
      firstPerson: false,
    });
    const anim = new HumanoidAnimationController(skinnedRig);
    disposables.push(skinnedRig);

    const b = skinnedRig.bones;

    if (withRifle) {
      const rifleGroup = new THREE.Group();
      const receiverGeo = new THREE.CylinderGeometry(0.03, 0.034, 0.42, 6);
      const barrelGeo = new THREE.CylinderGeometry(0.014, 0.016, 0.3, 6);
      const magGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.14, 5);
      applyPs2VertexShading(receiverGeo, 0x454a52, 0x1a1e22);
      applyPs2VertexShading(barrelGeo, 0x525860, 0x202428);
      applyPs2VertexShading(magGeo, 0x353940, 0x16181c);
      disposables.push(receiverGeo, barrelGeo, magGeo);

      const receiver = new THREE.Mesh(receiverGeo, ironMat);
      receiver.rotation.z = Math.PI / 2;
      rifleGroup.add(receiver);

      const barrel = new THREE.Mesh(barrelGeo, ironMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.34, 0.008, 0);
      rifleGroup.add(barrel);

      const mag = new THREE.Mesh(magGeo, ironMat);
      mag.rotation.z = -0.25;
      mag.position.set(0.06, -0.075, 0);
      rifleGroup.add(mag);

      // Slung across chest front (-Z in humanoidRig bind pose)
      rifleGroup.rotation.set(0, 0, -0.24);
      rifleGroup.position.set(-0.04, 0.08, -0.17);
      b.chest.add(rifleGroup);
    }

    return {
      group: skinnedRig.root,
      skinnedRig,
      anim,
      hips: b.hips,
      chestGroup: b.chest,
      headGroup: b.head,
      leftArm: b.leftUpperArm,
      leftForearm: b.leftForearm,
      rightArm: b.rightUpperArm,
      rightForearm: b.rightForearm,
      leftLeg: b.leftThigh,
      leftKnee: b.leftShin,
      rightLeg: b.rightThigh,
      rightKnee: b.rightShin,
    };
  };

  // === SCULPTED LOW-POLY PS2 UH-44 HELICOPTER BUILT FACING -Z (NOSE = -Z, TAIL = +Z) ===
  const heli = new THREE.Group();
  heli.visible = false;
  heli.rotation.order = 'YXZ';

  // Low-poly angular fuselage with carved starboard cabin doorway cutout
  const rawBodyGeo = new THREE.SphereGeometry(1, 14, 9).toNonIndexed();
  const rawPos = rawBodyGeo.getAttribute('position');
  const rawUv = rawBodyGeo.getAttribute('uv');
  const keptPos: number[] = [];
  const keptUv: number[] = [];
  for (let i = 0; i < rawPos.count; i += 3) {
    const cx = (rawPos.getX(i) + rawPos.getX(i + 1) + rawPos.getX(i + 2)) / 3;
    const cy = (rawPos.getY(i) + rawPos.getY(i + 1) + rawPos.getY(i + 2)) / 3;
    const cz = (rawPos.getZ(i) + rawPos.getZ(i + 1) + rawPos.getZ(i + 2)) / 3;
    // Starboard troop bay doorway cutout (aligned to crisp rectangular doorframe z = [-0.10, +0.86])
    if (cx > 0.66 && cy > -0.52 && cy < 0.42 && cz > -0.02 && cz < 0.32) {
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      keptPos.push(rawPos.getX(idx), rawPos.getY(idx), rawPos.getZ(idx));
      if (rawUv) keptUv.push(rawUv.getX(idx), rawUv.getY(idx));
    }
  }
  rawBodyGeo.dispose();
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
  if (keptUv.length > 0) {
    bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(keptUv, 2));
  }
  bodyGeo.computeVertexNormals();
  const radomeGeo = new THREE.ConeGeometry(0.62, 1.08, 7);
  const canopyGeo = new THREE.CylinderGeometry(0.65, 0.96, 0.9, 6);
  const tailBoomGeo = new THREE.CylinderGeometry(0.12, 0.25, 4.8, 7);
  const tailFinGeo = createSweptFinGeometry(0.78, 0.34, 1.18, 0.42, 0.08);
  const hStabGeo = createSweptFinGeometry(0.42, 0.24, 1.56, 0.14, 0.06);
  const cowlingGeo = new THREE.CylinderGeometry(0.28, 0.36, 1.95, 7);
  const exhaustGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.42, 7);
  const skidTubeGeo = new THREE.CylinderGeometry(0.038, 0.038, 3.5, 6);
  const skidTipGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.48, 6);
  const strutTubeGeo = new THREE.CylinderGeometry(0.028, 0.034, 0.88, 5);
  const mastGeo = new THREE.CylinderGeometry(0.075, 0.11, 0.42, 7);
  const hubCapGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.12, 7);
  const bladeGeo = createSweptFinGeometry(0.24, 0.16, 2.75, 0.08, 0.032);
  const tailBladeGeo = createSweptFinGeometry(0.14, 0.09, 0.68, 0.04, 0.022);

  applyPs2VertexShading(bodyGeo, 0x86929e, 0x3b424a);
  applyPs2VertexShading(radomeGeo, 0x76808a, 0x343b42);
  applyPs2VertexShading(tailBoomGeo, 0x78828d, 0x363c44);
  applyPs2VertexShading(tailFinGeo, 0x808a96, 0x3d444d);
  applyPs2VertexShading(hStabGeo, 0x7a8490, 0x3c434b);
  applyPs2VertexShading(cowlingGeo, 0x4b5159, 0x1d2126);
  applyPs2VertexShading(exhaustGeo, 0x3b4046, 0x171a1e);
  applyPs2VertexShading(skidTubeGeo, 0x4a5058, 0x20242a);
  applyPs2VertexShading(skidTipGeo, 0x4a5058, 0x20242a);
  applyPs2VertexShading(strutTubeGeo, 0x4a5058, 0x20242a);
  applyPs2VertexShading(mastGeo, 0x4f555e, 0x22262c);
  applyPs2VertexShading(hubCapGeo, 0x555b64, 0x24282e);
  applyPs2VertexShading(bladeGeo, 0x545a64, 0x22262b);
  applyPs2VertexShading(tailBladeGeo, 0x545a64, 0x22262b);

  disposables.push(
    bodyGeo,
    radomeGeo,
    canopyGeo,
    tailBoomGeo,
    tailFinGeo,
    hStabGeo,
    cowlingGeo,
    exhaustGeo,
    skidTubeGeo,
    skidTipGeo,
    strutTubeGeo,
    mastGeo,
    hubCapGeo,
    bladeGeo,
    tailBladeGeo,
  );

  const proceduralExterior = new THREE.Group();
  heli.add(proceduralExterior);

  const hull = new THREE.Mesh(bodyGeo, hullDoubleMat);
  hull.scale.set(1.15, 1.05, 2.5);
  proceduralExterior.add(hull);

  const radome = new THREE.Mesh(radomeGeo, hullMat);
  radome.rotation.x = -Math.PI / 2;
  radome.scale.set(1.05, 1.0, 0.78);
  radome.position.set(0, -0.18, -2.55);
  proceduralExterior.add(radome);

  // Faceted angular cockpit canopy facing -Z
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.scale.set(0.96, 0.78, 1.05);
  canopy.position.set(0, 0.25, -1.55);
  canopy.rotation.x = 0.65;
  proceduralExterior.add(canopy);

  // Tapered tail boom extending +Z
  const tailBoom = new THREE.Mesh(tailBoomGeo, hullMat);
  tailBoom.rotation.x = Math.PI / 2 - 0.03;
  tailBoom.position.set(0, 0.36, 4.4);
  proceduralExterior.add(tailBoom);

  const tailFin = new THREE.Mesh(tailFinGeo, hullMat);
  tailFin.rotation.y = Math.PI / 2;
  tailFin.position.set(0, 0.92, 6.55);
  proceduralExterior.add(tailFin);

  const hStab = new THREE.Mesh(hStabGeo, hullMat);
  hStab.rotation.x = Math.PI / 2;
  hStab.rotation.z = Math.PI / 2;
  hStab.position.set(0, 0.44, 6.15);
  proceduralExterior.add(hStab);

  // Sculpted turbine nacelle & twin angled exhausts
  const cowling = new THREE.Mesh(cowlingGeo, ironMat);
  cowling.rotation.x = Math.PI / 2;
  cowling.scale.set(1.05, 1.0, 0.82);
  cowling.position.set(0, 1.12, 0.12);
  proceduralExterior.add(cowling);

  for (const ex of [-0.2, 0.2]) {
    const exhaust = new THREE.Mesh(exhaustGeo, ironMat);
    exhaust.rotation.x = Math.PI / 2 + 0.15;
    exhaust.rotation.z = ex * 0.4;
    exhaust.position.set(ex, 1.1, 1.12);
    proceduralExterior.add(exhaust);
  }

  // Faceted orange NBI fuselage stripe (aft of doorway on starboard, full on port) & anti-collision beacon
  const hullStripeGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.35, 6);
  const strobeGeo = new THREE.OctahedronGeometry(0.072, 0);
  disposables.push(hullStripeGeo, strobeGeo);
  for (const sx of [-1, 1]) {
    const stripe = new THREE.Mesh(hullStripeGeo, stripeMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.scale.set(0.7, 1.0, sx === -1 ? 1.75 : 0.48);
    stripe.position.set(sx * 1.13, -0.05, sx === -1 ? -0.1 : -1.28);
    proceduralExterior.add(stripe);
  }
  const strobe = new THREE.Mesh(strobeGeo, strobeMat);
  strobe.position.set(0, 1.52, 6.72);
  proceduralExterior.add(strobe);

  // Tubular landing skids with curved upturned nose skis joined cleanly & splayed diagonal struts
  for (const sx of [-1, 1]) {
    const skid = new THREE.Mesh(skidTubeGeo, ironMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx * 1.12, -1.25, 0.25);
    proceduralExterior.add(skid);

    const skiTip = new THREE.Mesh(skidTipGeo, ironMat);
    skiTip.rotation.x = Math.PI / 2 - 0.55;
    skiTip.position.set(sx * 1.12, -1.14, -1.56);
    proceduralExterior.add(skiTip);

    for (const sz of [-0.7, 1.05]) {
      const strut = new THREE.Mesh(strutTubeGeo, ironMat);
      strut.rotation.z = sx * 0.22;
      strut.position.set(sx * 1.02, -0.84, sz);
      proceduralExterior.add(strut);
    }
  }

  // Main 4-blade swept airfoil rotor with hub cap & safety tip bands
  const rotor = new THREE.Group();
  rotor.position.set(0, 1.52, 0.1);
  const hubCap = new THREE.Mesh(hubCapGeo, ironMat);
  rotor.add(hubCap);
  const bladeTipGeo = createSweptFinGeometry(0.18, 0.15, 0.36, 0.02, 0.036);
  disposables.push(bladeTipGeo);
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group();
    arm.rotation.y = (b * Math.PI) / 2;
    const blade = new THREE.Mesh(bladeGeo, ironMat);
    blade.rotation.x = Math.PI / 2;
    blade.position.x = 1.42;
    arm.add(blade);
    const tip = new THREE.Mesh(bladeTipGeo, stripeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.x = 2.66;
    arm.add(tip);
    rotor.add(arm);
  }
  const mast = new THREE.Mesh(mastGeo, ironMat);
  mast.position.set(0, 1.35, 0.1);
  proceduralExterior.add(mast, rotor);

  // Tail rotor at +Z fin
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.18, 0.92, 6.55);
  const tailHub = new THREE.Mesh(strobeGeo, ironMat);
  tailRotor.add(tailHub);
  for (let b = 0; b < 2; b++) {
    const arm = new THREE.Group();
    arm.rotation.z = b * Math.PI;
    const tBlade = new THREE.Mesh(tailBladeGeo, ironMat);
    tBlade.position.x = 0.34;
    arm.add(tBlade);
    tailRotor.add(arm);
  }
  proceduralExterior.add(tailRotor);

  // Cabin interior bay (deck plate, ribbed floor slats, contoured canvas troop bench, structural bulkhead & sliding framed door)
  const cabin = new THREE.Group();
  const cFloorGeo = new THREE.CylinderGeometry(1.0, 1.02, 0.05, 8);
  const cRibGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.75, 5);
  const cBenchGeo = new THREE.CylinderGeometry(0.16, 0.19, 1.76, 6);
  const cBulkheadGeo = new THREE.CylinderGeometry(0.88, 0.96, 0.09, 8);
  const doorGlowGeo = new THREE.PlaneGeometry(0.96, 0.08);
  const doorGeo = createSweptFinGeometry(1.06, 1.06, 1.08, 0.0, 0.07);
  applyPs2VertexShading(doorGeo, 0x86909c, 0x454d56);
  disposables.push(cFloorGeo, cRibGeo, cBenchGeo, cBulkheadGeo, doorGlowGeo, doorGeo);

  const cFloor = new THREE.Mesh(cFloorGeo, floorMat);
  cFloor.scale.set(0.95, 1, 1.55);
  cFloor.position.set(0, -0.65, 0.3);
  cabin.add(cFloor);
  for (let r = -2; r <= 2; r++) {
    const rib = new THREE.Mesh(cRibGeo, ironMat);
    rib.rotation.z = Math.PI / 2;
    rib.position.set(0, -0.62, 0.25 + r * 0.48);
    cabin.add(rib);
  }

  const cBench = new THREE.Mesh(cBenchGeo, benchMat);
  cBench.rotation.z = Math.PI / 2;
  cBench.scale.set(0.42, 1, 1.55);
  cBench.position.set(0, -0.36, 1.35);

  const cBulkhead = new THREE.Mesh(cBulkheadGeo, benchMat);
  cBulkhead.rotation.x = Math.PI / 2;
  cBulkhead.scale.set(1.02, 1, 0.56);
  cBulkhead.position.set(0, 0.05, 1.65);
  cabin.add(cBench, cBulkhead);

  // Skinned low-poly Elias, Escort L, Escort R & Pilot facing -Z inside cabin
  const eliasRig = buildSkinnedActor('elias', false);
  eliasRig.group.scale.setScalar(1.0);
  eliasRig.group.position.set(0, -0.625, 1.35);
  eliasRig.group.rotation.y = 0;

  const guardLRig = buildSkinnedActor('escort', true);
  guardLRig.group.scale.setScalar(0.98);
  guardLRig.group.position.set(-0.62, -0.625, 1.35);
  guardLRig.group.rotation.y = 0.18;

  const guardRRig = buildSkinnedActor('escort', true);
  guardRRig.group.scale.setScalar(0.98);
  guardRRig.group.position.set(0.62, -0.625, 1.35);
  guardRRig.group.rotation.y = -0.18;

  const pilotRig = buildSkinnedActor('pilot', false);
  pilotRig.group.scale.setScalar(0.94);
  pilotRig.group.position.set(-0.34, -0.58, -1.05);
  pilotRig.group.rotation.y = 0;

  cabin.add(eliasRig.group, guardLRig.group, guardRRig.group, pilotRig.group);

  const cabinLight = new THREE.PointLight(0xffbe82, 5.8, 9.5, 1.0);
  cabinLight.position.set(0, 0.56, 0.55);
  cabin.add(cabinLight);

  const doorGlow = new THREE.Mesh(doorGlowGeo, doorGlowMat);
  doorGlow.rotation.y = Math.PI / 2;
  doorGlow.position.set(1.05, -0.60, 0.38);
  const door = new THREE.Mesh(doorGeo, hullDoubleMat);
  door.rotation.y = Math.PI / 2;
  door.position.set(1.13, -0.07, 0.38);
  const doorGlassGeo = new THREE.PlaneGeometry(0.44, 0.30);
  const doorGlass = new THREE.Mesh(doorGlassGeo, glassMat);
  doorGlass.position.set(0, 0.20, 0.045);
  door.add(doorGlass);
  const doorInnerGlass = new THREE.Mesh(doorGlassGeo, glassMat);
  doorInnerGlass.rotation.y = Math.PI;
  doorInnerGlass.position.set(0, 0.20, -0.045);
  door.add(doorInnerGlass);
  disposables.push(doorGlassGeo);
  const doorLight = new THREE.PointLight(0xd2e4f0, 0, 14, 1.2);
  doorLight.position.set(1.65, -0.25, 0.38);
  cabin.add(doorGlow, door);
  heli.add(doorLight);

  // ── Cabin & cockpit details: pilot/co-pilot seats, instrument panel, controls, rails, harness belts, door track ──
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2b3035, roughness: 0.84, metalness: 0.08, flatShading: true });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x5b5f3a, roughness: 0.95, metalness: 0, flatShading: true });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0c1a14, emissive: 0x2f9a6a, emissiveIntensity: 0.9, roughness: 0.4, flatShading: true });
  const warnMat = new THREE.MeshStandardMaterial({ color: 0x1a1006, emissive: 0xd98a36, emissiveIntensity: 0.9, flatShading: true });
  disposables.push(seatMat, strapMat, screenMat, warnMat);
  const cBox = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    disposables.push(g);
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    return o;
  };
  const cCyl = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.CylinderGeometry(r, r, len, 6);
    disposables.push(g);
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    return o;
  };
  // pilot (port) and co-pilot (starboard) seats: pedestal, cushion, tall backrest with headrest
  for (const sx of [-0.34, 0.34]) {
    cabin.add(
      cBox(0.2, 0.3, 0.22, ironMat, sx, -0.5, -0.98),
      cBox(0.48, 0.1, 0.5, seatMat, sx, -0.27, -0.98),
      cBox(0.48, 0.66, 0.09, seatMat, sx, 0.08, -0.72, 0.08),
      cBox(0.26, 0.16, 0.08, seatMat, sx, 0.46, -0.7, 0.08),
      cBox(0.05, 0.5, 0.02, strapMat, sx - 0.12, 0.05, -0.76, 0.08, 0, 0.3),
      cBox(0.05, 0.5, 0.02, strapMat, sx + 0.12, 0.05, -0.76, 0.08, 0, -0.3),
    );
  }
  // center console with throttle quadrant, collective (left of pilot) and cyclic sticks
  cabin.add(
    cBox(0.2, 0.2, 0.74, benchMat, 0, -0.42, -1.05),
    cBox(0.12, 0.05, 0.3, ironMat, 0, -0.3, -1.0),
    cCyl(0.022, 0.46, ironMat, -0.64, -0.26, -1.05, 1.15, 0, 0),
    cBox(0.06, 0.06, 0.1, seatMat, -0.64, -0.06, -1.24),
    cCyl(0.02, 0.4, ironMat, -0.34, -0.2, -1.32, 0.18, 0, 0),
    cCyl(0.02, 0.4, ironMat, 0.34, -0.2, -1.32, 0.18, 0, 0),
  );
  // instrument panel + glare shield with lit screens and warning lights
  cabin.add(
    cBox(1.18, 0.34, 0.12, benchMat, 0, 0.0, -1.58, -0.45),
    cBox(1.22, 0.06, 0.2, seatMat, 0, 0.17, -1.52),
  );
  for (const [px, py] of [[-0.4, 0.02], [-0.14, 0.02], [0.14, 0.02], [0.4, 0.02]] as [number, number][]) {
    cabin.add(cBox(0.2, 0.14, 0.02, screenMat, px, py, -1.5, -0.45));
  }
  for (const wx of [-0.5, -0.3, 0.3, 0.5]) cabin.add(cBox(0.04, 0.03, 0.02, warnMat, wx, -0.12, -1.47, -0.45));
  // overhead switch panel
  cabin.add(cBox(0.8, 0.07, 0.5, benchMat, 0, 0.6, -1.1));
  for (let i = -3; i <= 3; i++) cabin.add(cBox(0.03, 0.06, 0.03, warnMat, i * 0.1, 0.55, -1.08));
  // ceiling grab rails and door-side handholds
  for (const rx of [-0.55, 0.55]) cabin.add(cCyl(0.02, 1.3, ironMat, rx, 0.62, 0.75, Math.PI / 2, 0, 0));
  cabin.add(cCyl(0.022, 0.5, ironMat, 0.98, -0.1, -0.3), cCyl(0.022, 0.5, ironMat, 0.98, -0.1, 0.98));
  // troop seats: padded backrests, cushions and lap belts for Elias + both escorts
  for (const bx of [-0.62, 0, 0.62]) {
    cabin.add(
      cBox(0.5, 0.1, 0.46, seatMat, bx, -0.31, 1.33),
      cBox(0.5, 0.6, 0.09, seatMat, bx, 0.0, 1.56),
      cBox(0.36, 0.035, 0.035, strapMat, bx, -0.14, 1.25),
      cBox(0.04, 0.5, 0.02, strapMat, bx + (bx >= 0 ? -0.1 : 0.1), 0.02, 1.5, 0, 0, bx >= 0 ? 0.35 : -0.35),
    );
  }
  // cargo tie-down rings and rails on the deck
  for (const rz of [-0.2, 0.4, 1.0]) for (const rx of [-0.8, 0.8]) cabin.add(cBox(0.08, 0.03, 0.08, ironMat, rx, -0.6, rz));
  // Starboard doorway solid interior bulkhead framing (seals sphere cutout perimeter cleanly around z = [-0.10, +0.86])
  cabin.add(
    // Aft wall section behind doorway (z = 0.86..1.72) & forward wall section ahead of doorway (z = -0.78..-0.10)
    cBox(0.08, 1.24, 0.88, benchMat, 1.06, -0.02, 1.29),
    cBox(0.08, 1.24, 0.72, benchMat, 1.06, -0.02, -0.46),
    // Upper header lintel and lower sill framing the rectangular doorway
    cBox(0.09, 0.34, 1.10, benchMat, 1.06, 0.56, 0.38),
    cBox(0.09, 0.16, 1.10, benchMat, 1.06, -0.64, 0.38),
    // Inner structural doorway jamb columns
    cBox(0.08, 1.04, 0.07, ironMat, 1.05, -0.07, -0.12),
    cBox(0.08, 1.04, 0.07, ironMat, 1.05, -0.07, 0.88),
  );
  // sliding door track (top + bottom rail along the starboard side) and a pull handle on the door
  cabin.add(
    cBox(0.05, 0.05, 2.45, ironMat, 1.14, 0.45, 0.88),
    cBox(0.05, 0.05, 2.45, ironMat, 1.14, -0.60, 0.88),
  );
  const doorHandleGeo = new THREE.BoxGeometry(0.2, 0.05, 0.06);
  disposables.push(doorHandleGeo);
  const doorHandle = new THREE.Mesh(doorHandleGeo, ironMat);
  doorHandle.position.set(0.38, -0.1, -0.05);
  door.add(doorHandle);
  // cockpit glow + cool front fill + red cabin tactical dome light
  const cockpitGlow = new THREE.PointLight(0x76e0c2, 2.2, 4.5, 1.0);
  cockpitGlow.position.set(0, 0.14, -1.22);
  const cabinFrontFill = new THREE.PointLight(0x88acd4, 2.8, 7.5, 1.0);
  cabinFrontFill.position.set(0, 0.28, -0.25);
  const domeRed = new THREE.PointLight(0xff5538, 1.15, 4.2, 1.1);
  domeRed.position.set(0, 0.56, 0.95);
  cabin.add(cockpitGlow, cabinFrontFill, domeRed);

  heli.add(cabin);

  // Exterior fuselage/skid fill + forward-nose downward spotlight + volumetric beam cone
  const extFill = new THREE.PointLight(0x88b4d8, 4.2, 16, 1.4);
  extFill.position.set(2.2, -2.4, 0.2);
  heli.add(extFill);

  const searchSpot = new THREE.SpotLight(0xdff2ff, 90, 45, 0.5, 0.6, 1.2);
  searchSpot.position.set(0, -0.9, -1.5);
  searchSpot.target.position.set(0, -12, -3);
  heli.add(searchSpot, searchSpot.target);

  const beamGeo = new THREE.CylinderGeometry(0.18, 2.8, 14, 10, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xd8ebff,
    transparent: true,
    opacity: 0.065,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(beamGeo, beamMat);
  const searchBeam = new THREE.Mesh(beamGeo, beamMat);
  searchBeam.position.set(0, -7.2, -2.3);
  searchBeam.rotation.x = -0.18;
  heli.add(searchBeam);

  heli.scale.setScalar(1.15);
  root.add(heli);

  // Rotor downwash ring over +15m drop deck
  const washGeo = new THREE.RingGeometry(1.1, 4.6, 18);
  const washMat = new THREE.MeshBasicMaterial({
    color: 0xc2d0de,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(washGeo, washMat);
  const washRing = new THREE.Mesh(washGeo, washMat);
  washRing.rotation.x = -Math.PI / 2;
  washRing.position.set(ELIAS_DROP_POS.x - 0.6, DROP_PLATFORM_Y + 0.08, ELIAS_DROP_POS.z);
  washRing.visible = false;
  root.add(washRing);

  // Faceted low-poly tied burlap sack (LatheGeometry with cinched neck collar + rope band)
  const sackProfile = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.15, -0.19),
    new THREE.Vector2(0.20, -0.06),
    new THREE.Vector2(0.19, 0.10),
    new THREE.Vector2(0.12, 0.21),
    new THREE.Vector2(0.15, 0.25),
    new THREE.Vector2(0.0, 0.26),
  ];
  const sackGeo = new THREE.LatheGeometry(sackProfile, 8);
  const ropeGeo = new THREE.TorusGeometry(0.125, 0.018, 5, 8);
  applyPs2VertexShading(sackGeo, 0xcab89b, 0x6c5d49, 0.1);
  disposables.push(sackGeo, ropeGeo);
  const sack = new THREE.Mesh(sackGeo, hoodMat);
  const sackRope = new THREE.Mesh(ropeGeo, benchMat);
  sackRope.rotation.x = Math.PI / 2;
  sackRope.position.y = -0.17;
  sack.add(sackRope);
  sack.visible = false;
  root.add(sack);

  // Sculpted low-poly runner tactical backpack (tapered main hull, domed storm flap, straps, side pouch, orange band, top handle)
  const pack = new THREE.Group();
  const packMainGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.48, 7);
  const packLidGeo = new THREE.IcosahedronGeometry(0.16, 0);
  const packBandGeo = new THREE.CylinderGeometry(0.185, 0.195, 0.09, 7);
  const packPouchGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.24, 6);
  const packStrapGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.38, 5);
  const packHandleGeo = new THREE.TorusGeometry(0.055, 0.012, 4, 6, Math.PI);
  applyPs2VertexShading(packMainGeo, 0x6f8268, 0x323d2e);
  applyPs2VertexShading(packLidGeo, 0x768a6f, 0x3a4736);
  applyPs2VertexShading(packPouchGeo, 0x3b4045, 0x1a1d20);
  applyPs2VertexShading(packStrapGeo, 0x2f343a, 0x15181c);
  disposables.push(
    packMainGeo,
    packLidGeo,
    packBandGeo,
    packPouchGeo,
    packStrapGeo,
    packHandleGeo,
  );

  const packHull = new THREE.Mesh(packMainGeo, packMat);
  packHull.scale.set(1.05, 1.0, 0.68);
  const packLid = new THREE.Mesh(packLidGeo, packMat);
  packLid.scale.set(1.06, 0.62, 0.72);
  packLid.position.y = 0.22;
  const packBand = new THREE.Mesh(packBandGeo, stripeMat);
  packBand.scale.set(1.04, 1.0, 0.68);
  packBand.position.y = 0.08;
  const packPouch = new THREE.Mesh(packPouchGeo, benchMat);
  packPouch.position.set(0.19, -0.05, 0.02);
  const packHandle = new THREE.Mesh(packHandleGeo, ironMat);
  packHandle.position.set(0, 0.31, -0.04);
  pack.add(packHull, packLid, packBand, packPouch, packHandle);
  for (const sx of [-0.1, 0.1]) {
    const strap = new THREE.Mesh(packStrapGeo, ironMat);
    strap.position.set(sx, 0.02, -0.13);
    pack.add(strap);
  }
  pack.visible = false;
  root.add(pack);

  // Exterior staggered Elias on +15m drop deck after doorway throw (t = 24.1..38.8)
  const dropEliasRig = buildSkinnedActor('elias', false);
  dropEliasRig.group.scale.setScalar(1.02);
  dropEliasRig.group.position.set(ELIAS_DROP_POS.x, ELIAS_DROP_POS.y, ELIAS_DROP_POS.z);
  dropEliasRig.group.rotation.y = Math.PI * 1.15;
  dropEliasRig.group.visible = false;
  root.add(dropEliasRig.group);

  const hide = () => {
    heli.visible = false;
    sack.visible = false;
    washRing.visible = false;
    pack.visible = false;
    dropEliasRig.group.visible = false;
    pack.position.set(
      ACT1_SCENE1_DROP.packEnd.x,
      ACT1_SCENE1_DROP.packEnd.y,
      ACT1_SCENE1_DROP.packEnd.z,
    );
    pack.rotation.set(1.3, 0.4, 0.3);
  };

  const rig: CutscenePropsRig = {
    root,
    heli,
    proceduralExterior,
    cabin,
    ps2HeliRig: null,
    door,
    doorLight,
    cabinLight,
    rotor,
    tailRotor,
    searchBeam,
    searchSpot,
    washRing,
    washMat,
    strobeMat,
    elias: eliasRig.group,
    guardL: guardLRig.group,
    guardR: guardRRig.group,
    eliasRig,
    dropEliasRig,
    guardLRig,
    guardRRig,
    pilotRig,
    sack,
    pack,
    look: new THREE.Vector3(),
    hide,
    disposables,
  };

  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadPs2HelicopterAsset()
      .then((template) => {
        if (!root.parent) return;
        const ps2HeliRig = createPs2HelicopterInstance(template, {
          noseDirection: '-Z',
          scale: 0.78,
          offset: { x: 0, y: 0.14, z: 1.24 },
        });
        ps2HeliRig.group.visible = false;
        heli.add(ps2HeliRig.group);
        searchSpot.position.set(0, -0.95, -2.7);
        searchSpot.target.position.set(0, -12, -4.4);
        searchBeam.position.set(0, -7.25, -3.55);
        disposables.push(...ps2HeliRig.disposables);
        rig.ps2HeliRig = ps2HeliRig;
      })
      .catch(() => {
        // Keep procedural helicopter fallback if asset load fails.
      });
  }

  return rig;
}

export function updateCutsceneProps(
  rig: CutscenePropsRig,
  frame: CutsceneFrame,
  dt: number,
  px: number,
  py: number,
  pz: number,
): void {
  rig.root.visible = true;
  const t = frame.t;
  const h = frame.heli;

  // Cabin beatdown hit impulses: rifle butt at 18.2s (u), head shove at 22.1s (d)
  const isAct1 = frame.sceneId === 'act1_scene1_drop';
  const u = isAct1 && t >= 18.2 ? Math.exp(-(t - 18.2) * 7) : 0;
  const d = isAct1 && t >= 22.1 ? Math.exp(-(t - 22.1) * 7) : 0;

  rig.heli.visible = h.visible;
  rig.heli.position.set(h.x, h.y, h.z);
  const cabinShake = isAct1 && t < 24.0 ? 1 : 0;
  rig.heli.rotation.set(
    h.pitch + cabinShake * Math.sin(t * 4.1) * 0.01,
    h.yaw,
    h.roll + cabinShake * Math.sin(t * 6.3) * 0.012 + (u + d) * 0.03,
    'YXZ',
  );
  rig.heli.updateMatrixWorld(true);

  const strobeBlink = Math.sin(t * 7.2) > 0.45;
  rig.strobeMat.color.setHex(strobeBlink ? 0xff4033 : 0x52120e);
  rig.cabinLight.intensity = 5.8 + (strobeBlink ? 0.45 : 0) + Math.sin(t * 21) * 0.12;

  // Starboard door opens t = 38.6..39.15; guards grab and hurl Elias out doorway t = 38.9..39.45 (or wide open for extraction heli drop)
  const doorOpen = isAct1 ? clamp01((t - 38.6) / 0.55) : 1;
  const shove = isAct1 ? clamp01((t - 38.9) / 0.48) : 0;
  const hurl = shove * shove;
  rig.door.position.z = 0.38 + 1.08 * doorOpen;
  rig.doorLight.intensity = 6.5 * doorOpen;

  // Skinned seated breathing, anxious pleading, beatdown slump, & physical doorway hurl (rotational chest breath only)
  const breathElias = Math.sin(t * 3.8) * 0.022;
  const talkPull = t >= 9.3 && t <= 17.9 ? Math.sin((t - 9.3) * 6.5) * 0.08 : 0;
  rig.eliasRig.anim.playClipDirect('idle', 0.4, dt);
  rig.elias.visible = isAct1 && frame.ragdoll === null && t < 39.45;
  rig.elias.position.set(
    1.12 * hurl - 0.15 * u + 0.1 * d,
    -0.625 + 0.32 * clamp01(shove * 2),
    1.35 - 0.52 * shove,
  );
  rig.elias.rotation.set(
    0.25 * (u + d) + 0.65 * shove,
    0,
    -0.4 * u + 0.35 * d - 0.55 * hurl,
  );
  rig.eliasRig.hips.position.set(0, 0.44, 0.04);
  rig.eliasRig.hips.rotation.set(0, 0, 0);
  rig.eliasRig.chestGroup.scale.set(1, 1, 1);
  rig.eliasRig.chestGroup.rotation.set(
    -0.08 + breathElias - talkPull * 0.35 - 0.42 * u - 0.25 * shove,
    Math.sin(t * 1.6) * 0.05 - 0.22 * d,
    -0.18 * u + 0.24 * d,
  );
  rig.eliasRig.headGroup.rotation.set(
    -0.12 - breathElias * 0.4 + Math.sin(t * 2.1) * 0.05 + talkPull - 0.32 * u + 0.34 * d,
    Math.sin(t * 1.1) * 0.14 + 0.42 * d,
    -0.25 * d,
  );
  rig.eliasRig.leftArm.rotation.set(0.55 + talkPull - 0.3 * hurl, 0.12, -0.22 - 0.4 * hurl);
  rig.eliasRig.leftForearm.rotation.set(0.85, 0, 0);
  rig.eliasRig.rightArm.rotation.set(0.55 + talkPull - 0.3 * hurl, -0.12, 0.22 + 0.4 * hurl);
  rig.eliasRig.rightForearm.rotation.set(0.85, 0, 0);
  rig.eliasRig.leftLeg.rotation.set(1.32, 0, -0.06);
  rig.eliasRig.leftKnee.rotation.set(-1.32, 0, 0);
  rig.eliasRig.rightLeg.rotation.set(1.32, 0, 0.06);
  rig.eliasRig.rightKnee.rotation.set(-1.32, 0, 0);
  if (rig.eliasRig.skinnedRig.isElias60 && rig.eliasRig.skinnedRig.bones60) {
    applyFingerCurlToBones(rig.eliasRig.skinnedRig.bones60, 'l', 0.42);
    applyFingerCurlToBones(rig.eliasRig.skinnedRig.bones60, 'r', 0.42);
  }

  // Guard L (rifle-butt ribs strike at 18.2s + doorway grab/shove)
  const commTap = t >= 12.1 && t <= 15.1 ? Math.sin(((t - 12.1) / 3.0) * Math.PI) : 0;
  rig.guardLRig.anim.playClipDirect('idle', 0.35, dt);
  rig.guardL.rotation.set(-0.18 * shove - 0.22 * u, 0.18 - 0.35 * u, 0);
  rig.guardLRig.hips.position.set(0, 0.44, 0.04);
  rig.guardLRig.hips.rotation.set(0, 0, 0);
  rig.guardLRig.chestGroup.rotation.set(-0.04 - 0.24 * u, Math.sin(t * 0.7) * 0.09 - 0.3 * u, 0);
  rig.guardLRig.headGroup.rotation.set(-0.05, Math.sin(t * 0.9) * 0.18, 0);
  rig.guardLRig.leftArm.rotation.set(0.48 + commTap * 0.9 + 0.3 * u, 0.2, -0.22);
  rig.guardLRig.leftForearm.rotation.set(0.75 + commTap * 1.0, 0, 0);
  rig.guardLRig.rightArm.rotation.set(0.55 + shove * 0.6 + 0.65 * u, -0.2 - 0.35 * u, 0.2);
  rig.guardLRig.rightForearm.rotation.set(0.8 - shove * 0.4 + 0.35 * u, 0, 0);
  rig.guardLRig.leftLeg.rotation.set(1.3, 0, -0.06);
  rig.guardLRig.leftKnee.rotation.set(-1.3, 0, 0);
  rig.guardLRig.rightLeg.rotation.set(1.3, 0, 0.06);
  rig.guardLRig.rightKnee.rotation.set(-1.3, 0, 0);

  // Guard R (head shove at 22.1s + doorway throw)
  const nod = t >= 18.1 && t <= 19.8 ? Math.sin((t - 18.1) * Math.PI * 2.5) * 0.14 : 0;
  rig.guardRRig.anim.playClipDirect('idle', 0.35, dt);
  rig.guardR.rotation.set(-0.22 * d, -0.18 - 0.6 * shove + 0.35 * d, 0);
  rig.guardRRig.hips.position.set(0, 0.44, 0.04);
  rig.guardRRig.hips.rotation.set(0, 0, 0);
  rig.guardRRig.chestGroup.rotation.set(
    -0.05 - shove * 0.25 - 0.22 * d,
    Math.sin(t * 0.85) * 0.12 + 0.28 * d,
    0,
  );
  rig.guardRRig.headGroup.rotation.set(-0.08 - nod, -0.15 + Math.sin(t * 0.7) * 0.16, 0);
  rig.guardRRig.leftArm.rotation.set(0.62 + shove * 0.7 + 0.75 * d, 0.24 + 0.3 * d, -0.18);
  rig.guardRRig.leftForearm.rotation.set(0.85 - shove * 0.5 - 0.45 * d, 0, 0);
  rig.guardRRig.rightArm.rotation.set(0.52 + shove * 0.7, -0.26, 0.18);
  rig.guardRRig.rightForearm.rotation.set(0.78 - shove * 0.5, 0, 0);
  rig.guardRRig.leftLeg.rotation.set(1.3, 0, -0.06);
  rig.guardRRig.leftKnee.rotation.set(-1.3, 0, 0);
  rig.guardRRig.rightLeg.rotation.set(1.3, 0, 0.06);
  rig.guardRRig.rightKnee.rotation.set(-1.3, 0, 0);

  // Exterior ragdoll-driven Elias (doorway freefall -> concrete deck impact -> slide -> recovery kneel/stand)
  const rag = frame.ragdoll;
  const showExteriorElias = rag !== null && !frame.hands;
  rig.dropEliasRig.group.visible = showExteriorElias;
  if (showExteriorElias && rag) {
    const recoveryClip = !rag.grounded
      ? 'fall'
      : frame.sceneId === 'act1_scene1_drop'
        ? 'crouchIdle'
        : 'getUp';
    rig.dropEliasRig.anim.playClipDirect(recoveryClip, 0.48, dt);

    rig.dropEliasRig.group.position.set(rag.pos.x, rag.pos.y, rag.pos.z);
    rig.dropEliasRig.group.rotation.order = 'YXZ';
    rig.dropEliasRig.group.rotation.set(rag.rootRot.x, rag.rootRot.y, rag.rootRot.z);

    // Blend multi-joint ragdoll springs smoothly over the underlying AnimationMixer recovery clip
    applyRagdollPoseToBones(
      rig.dropEliasRig.skinnedRig.bones,
      rig.dropEliasRig.skinnedRig.restPositions,
      rag,
    );
    if (rig.dropEliasRig.skinnedRig.isElias60 && rig.dropEliasRig.skinnedRig.bones60) {
      const fingerCurl = rag.grounded ? 0.36 : 0.22;
      applyFingerCurlToBones(rig.dropEliasRig.skinnedRig.bones60, 'l', fingerCurl);
      applyFingerCurlToBones(rig.dropEliasRig.skinnedRig.bones60, 'r', fingerCurl);
    }
  }

  // Pilot
  rig.pilotRig.anim.playClipDirect('idle', 0.35, dt);
  rig.pilotRig.hips.position.set(0, 0.44, 0.04);
  rig.pilotRig.hips.rotation.set(0, 0, 0);
  rig.pilotRig.chestGroup.rotation.set(-0.08, Math.sin(t * 0.6) * 0.08, 0);
  rig.pilotRig.headGroup.rotation.set(-0.08, Math.sin(t * 1.1) * 0.22, 0);
  rig.pilotRig.rightArm.rotation.set(0.65, 0, 0.1);
  rig.pilotRig.rightForearm.rotation.set(0.75, 0, 0);
  rig.pilotRig.leftLeg.rotation.set(1.28, 0, -0.08);
  rig.pilotRig.leftKnee.rotation.set(-1.28, 0, 0);
  rig.pilotRig.rightLeg.rotation.set(1.28, 0, 0.08);
  rig.pilotRig.rightKnee.rotation.set(-1.28, 0, 0);

  const showPs2Exterior = rig.ps2HeliRig !== null && frame.shot?.target !== 'cabin';
  rig.proceduralExterior.visible = !showPs2Exterior;
  rig.cabin.visible = !showPs2Exterior;
  if (rig.ps2HeliRig) {
    rig.ps2HeliRig.group.visible = showPs2Exterior;
    stepPs2HelicopterRotors(rig.ps2HeliRig, dt, 38 * frame.timeScale, 55 * frame.timeScale);
    applyPs2HelicopterDoorOpen(rig.ps2HeliRig, doorOpen);
  }

  rig.rotor.rotation.y += dt * 38 * frame.timeScale;
  rig.tailRotor.rotation.z += dt * 55 * frame.timeScale;

  // Exterior searchbeam & +15m drop deck rotor downwash
  const beamOn = h.visible && (isAct1 ? t >= 24.0 : true);
  rig.searchBeam.visible = beamOn;
  rig.searchSpot.visible = beamOn;

  const washEnv = !h.visible
    ? 0
    : isAct1
      ? t >= 34.0 && t <= 47.7
        ? Math.sin(clamp01((t - 34.0) / 13.7) * Math.PI)
        : 0
      : t <= 3.8
        ? Math.sin(clamp01(t / 3.8) * Math.PI)
        : 0;
  rig.washRing.visible = washEnv > 0.02;
  rig.washMat.opacity = washEnv * 0.22;
  rig.washRing.scale.setScalar(0.85 + ((t * 1.6) % 1) * 0.55);

  rig.sack.visible = frame.sack && !showExteriorElias;
  rig.sack.position.set(px, py + 1.6, pz);

  const p = frame.pack;
  rig.pack.visible = p.visible;
  rig.pack.position.set(p.x, p.y, p.z);
  rig.pack.rotation.set(p.spin + 1.3 * Math.min(1, p.spin), 0.4, 0.3);
}
