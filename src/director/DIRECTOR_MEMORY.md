# DIRECTOR_MEMORY.md

Shared notebook for any AI assistant working on **Project Hoppers** cutscenes and Director Mode.
Read this file at the start of any task touching cutscenes, characters, or Director Mode, and update it at the end.

## Architecture & Removal Switch
- **Single Switch**: `src/director/config.ts` exports `DIRECTOR_MODE_ENABLED`. Setting it to `false` disables all Director Mode toggles (`F2` key + Title screen secret multi-tap), overlays, free camera controls, and live overrides while keeping normal gameplay and `act1_scene1_drop.scene.json` intact.
- **Directory Boundary**: All Director Mode pose/timeline/UI logic, schemas, pose presets, and plain-text scenes live inside `src/director/`.
- **Runtime World & Visual Rules**:
  - PS2 flat-shaded look, **zero Bayer dithering**, gameplay vertical FOV locked to **`60`** (`settings.fov`), crisp CSS without `backdrop-blur` over WebGL.
  - Title Screen and Main Menu render directly in the real game San Heredio world (`MENU_ROOFTOP_ORIGIN = { x: -34, y: 24, z: 24 }`) through `MotionBlurCompositor` (no separate mini-scene).

## Scene Registry (`src/director/scenes/`)
- `act1_scene1_drop.scene.json` (`act1_scene1_drop`): **Act 1: The Drop** (`79.5s`). Helicopter cabin infiltration (`0s–38.6s`), doorway ejection & ragdoll drop onto `+15m` cistern deck (`39.45s–53.0s`), helicopter climb-out, and Elias wakeup.
- `title.scene.json` (`title`): **Title Screen · San Heredio Rooftop** (`MENU_ROOFTOP_ORIGIN`, dusk `17.75h`, warm key + cool blue rim, wide elevated framing with Elias in `rooftop_confident` on the right third + `breathing` overlay & subtle `cameraDrift`).
- `main-menu.scene.json` (`main-menu`): **Main Menu · San Heredio Rooftop** (slightly closer mid-shot with Elias cleanly on the right side clear of left-aligned menu typography, dusk lighting & dust motes).

## Pose Library (`src/director/poses/`)
- `a_pose.pose.json` (`A-Pose`): Neutral clean reference A-pose.
- `idle_relaxed.pose.json` (`Idle`): Natural relaxed stance with breathing/shift.
- `walk_stride.pose.json` (`Walk`): Mid-stride weight transfer pose.
- `rooftop_confident.pose.json` (`Rooftop`): Signature Elias San Heredio rooftop look (head tracking camera, subtle asymmetric stance, relaxed finger curl).

## Characters & 60-Bone Elias Rig (`src/game/eliasModel.ts`, `src/game/characterRig.ts`)
- `elias`: Unified 60-bone Elias Vega model (`isElias60: true`, red skull-print t-shirt, dark indigo jeans, leather boots, stylized swept dark hair, `ELIAS_60_BONE_NAMES` including clavicle/arm/forearm/hand + 15 finger phalanges per hand + thigh/shin/foot/toe + `eye_l` / `eye_r`). Currently backed by the procedural 60-bone PS2 model (`ELIAS_EMBEDDED_GLB_BASE64 = null`) with drop-in `loadEliasModel()` GLB hydration support.
- `escort`: Warden / Tally (21-bone standard tactical slate rig).
- `pilot`: Ghost One UH-44 pilot (21-bone standard flight suit).
- `runner`: Sector Runner (21-bone standard grey/amber jacket).

## Animation Clips (`CHARACTER_CLIP_NAMES` in `src/game/characterClips.ts`)
21 procedural clips driven by `HumanoidAnimationController` (maps standard semantic bones seamlessly onto both 21-bone rigs and the 60-bone Elias rig via `resolveRigBone`):
`idle`, `walk`, `run`, `sprint`, `crouchIdle`, `crouchWalk`, `jump`, `fall`, `land`, `roll`, `slide`, `vault`, `mantle`, `hang`, `shimmyLeft`, `shimmyRight`, `climbUp`, `climbDown`, `balanceWalk`, `getUp`, `deadSplat`.

## Status & Progress Log
- **Phases 1–6 (Complete & Verified)**: Scene JSON format (`act1_scene1_drop`), mobile timeline sheet, Free Cam, all 8 tracks, sound cues, Take Recorder (`Rec`), AI notes & JSON import/export.
- **Pose Editor & Real-World Menu Update (Complete)**:
  - Unified 60-bone Elias rig (`src/game/eliasModel.ts`, `src/game/characterRig.ts`, `src/game/humanoidRig.ts`) across Title Screen, Main Menu, Act 1 cutscene, Director actors, and gameplay.
  - Real-world `title.scene.json` and `main-menu.scene.json` built on San Heredio Rooftop Overlook (`MENU_ROOFTOP_ORIGIN` in `worldBuilder.ts`) with custom `sunLight`, `rimLight`, `hemiLight`, PostFX, and smooth 1.15s Title -> Menu camera glide in `GameCanvas.tsx`.
  - Blender-style mobile-first Pose Editor: 60-bone wireframe + clickable bone dots + XY/Z drag rotation gizmo (`SkeletonOverlay.tsx`), 2-bone IK solver (`ikSolver.ts`) for `leftHand`/`rightHand`/`leftFoot`/`rightFoot` with pole control, Head & Eyes Look-At, Finger Curl L/R, Mirror L↔R, Undo/Redo, Starter Presets, Breathing + Weight Shift overlay, Pose Library (`src/director/poses/*.pose.json` + localStorage), per-keyframe easing, Scene Switcher, Layout Guides, Look/Lighting/PostFX tab, and Still PNG (`1920x1080` & `1080x1920`, PS2 ON/OFF) + 360° WebM Turntable capture.
  - Verified clean build (`tsc --noEmit`), 92/92 unit tests (`tsx --test`), and live desktop/mobile browser renders with zero runtime errors/warnings, unified 60-bone clip track mapping (`STANDARD_TO_60_BONE`), inward anatomical finger curl, top-horizon title framing, and compact single-row mobile Director topbar.
- **Skinned 60-Bone Binding, Breathing & Act 1 Cabin Fixes (Complete & Verified)**:
  - Fixed `buildCharacterSkinnedRig` in `src/game/characterRig.ts` so `mergeSkinnedParts` receives both `skel.boneIndexMap` (`StandardBoneName` keys) and `skel.boneIndexMap60` (`Elias60BoneName` keys), ensuring 0% of Elias's body vertices fall back to `root` (`0`).
  - Removed non-uniform `spine_03` / `chestGroup` parent bone scaling from breathing (`ikSolver.ts`, `directorActors.ts`, `openingCutscene.ts`) and added clean bone-rest reset before clip evaluation in `directorActors.ts` so untracked bones never accumulate drift.
  - Added external GLB alias mapping (`calf_l/r`, `fingers_01-03_l/r`) in `eliasModel.ts` (note: external `elias-ps2-rigged.glb` / `ELIAS_GLB_BASE64` has not been provided in the workspace yet, so the unified procedural 60-bone rig remains active with drop-in `loadEliasModel()` readiness).
  - Fixed Act 1 helicopter cabin doorway (`openingCutscene.ts`): tightened fuselage sphere cutout, added solid interior bulkhead framing around a rectangular doorway (`z = [-0.10, +0.86]`) sealed completely by the sliding door when closed, and balanced warm/cool multi-light cabin illumination & interior material values.
