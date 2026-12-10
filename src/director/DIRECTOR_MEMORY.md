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

## Animation Clips (`src/director/clips/*.clip.json`, `CHARACTER_CLIP_NAMES` in `src/game/characterClips.ts`)
34 editable keyframe `.clip.json` files loaded dynamically through `src/director/clipLibrary.ts` (`localStorage` overrides + live rig reload via Director Mode `Clips` button / `ClipEditorModal.tsx`) and mapped seamlessly onto Elias's 60-bone rig (`resolveRigBone`):
`idle`, `walk`, `run`, `sprint`, `skidStop`, `crouchIdle`, `crouchWalk`, `jump`, `jumpShort`, `fall`, `land`, `landHard`, `roll`, `diveRoll`, `vault`, `speedVault`, `lazyVault`, `kongVault`, `mantle`, `mantleSlow`, `balanceCrouch`, `hang`, `ledgeCatch`, `braceHang`, `ledgeHop`, `dropToHang`, `shimmy`, `pipeClimb`, `ladderClimb`, `ladderSlide`, `fenceClimb`, `collapsed`, `getUp`, `deadSplat`.

## Status & Progress Log
- **Phases 1–6 (Complete & Verified)**: Scene JSON format (`act1_scene1_drop`), mobile timeline sheet, Free Cam, all 8 tracks, sound cues, Take Recorder (`Rec`), AI notes & JSON import/export.
- **Pose Editor & Real-World Menu Update (Complete)**:
  - Unified 60-bone Elias rig (`src/game/eliasModel.ts`, `src/game/characterRig.ts`, `src/game/humanoidRig.ts`) across Title Screen, Main Menu, Act 1 cutscene, Director actors, and gameplay.
  - Real-world `title.scene.json` and `main-menu.scene.json` built on San Heredio Rooftop Overlook (`MENU_ROOFTOP_ORIGIN` in `worldBuilder.ts`) with custom `sunLight`, `rimLight`, `hemiLight`, PostFX, and smooth 1.15s Title -> Menu camera glide in `GameCanvas.tsx`.
  - Blender-style mobile-first Pose Editor (`SkeletonOverlay.tsx`), 2-bone IK solver (`ikSolver.ts`), Pose Library (`src/director/poses/*.pose.json`), Scene Switcher, Layout Guides, Look/Lighting/PostFX tab, Still PNG & 360° WebM Turntable capture, and live `Clips` Keyframe Editor (`ClipEditorModal.tsx`).
- **Skinned 60-Bone Binding, Breathing & Act 1 Cabin Fixes (Complete & Verified)**:
  - Zero fallback root weights in `mergeSkinnedParts`, zero scale-based chest breathing meltdown, bone-rest reset before clip evaluation, and sealed Act 1 helicopter cabin doorway.
- **Parkour Animations + Mechanics (Complete & Verified)**:
  - **Editable 34-Clip Library**: Converted all clips to `src/director/clips/*.clip.json`, wired `getClipDataMap(true)` live overrides and `world.reloadCharacterClips()`, plus `Clips` modal editor in Director Mode.
  - **Locomotion, Jump & Land Upgrades**: `sprint` 0.8s acceleration burst + turn lean/bank, auto-cancelling `skidStop`, `run` vs `short` jump selection, `light` (`0.2s`, speed kept) vs `hard` (`0.5s`, crouch compression + dampened exit) landings, preserving `1.6m / 3.1m / 4.5m` drop rules.
  - **`diveRoll` & Upgraded `roll`**: Forward sprint dive over open ground and low hurdles (`diveClearBoxId`), 360° pitch/arm reach, and `~70%` exit speed retention.
  - **Vault Subtypes + Surface IK**: Automatic/contextual `speedVault` (`0.55s`), `lazyVault` (`0.70s` cross-arm), and `kongVault` (`0.70s` double-palm push + buffered `diveRoll` chain) with real obstacle surface hand IK targets (`vaultHandTarget`).
  - **Ledge Catch, Brace Hang & Shimmy**: `ledgeCatch` (`0.15s`) -> wall-braced `braceHang` vs open-air free `hanging` (higher stamina drain) + `0.75 m/s` `shimmy` with foot/knee brace IK and `playBraceScrape()`.
  - **Ledge Hop & Drop To Hang**: `ledgeHop` (`0.15s` windup + sideways/upward reach within `2.55m`/`1.22m`, falling back to `ledgeJump` out of range) and `dropToHang` from top edges (`crouchJustPressed`).
  - **Mantle Speed Split, Top Balance & No Wall Pop**: `mantle` fast (`0.7s` from running catch) vs `mantleSlow` (`1.15s` from hang with mid-pull effort pause) -> `0.3s` top/precision `balanceCrouch`; `WALL_POP_ENABLED = false` stays off (no wall running, leaps, or kicks).

