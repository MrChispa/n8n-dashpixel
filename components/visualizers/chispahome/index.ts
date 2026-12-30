export { ChispaHome, default } from "./ChispaHome";
export type { ChispaHomeProps } from "./ChispaHome";
export type { ChispaHomeLabels } from "./labels";
export { defaultLabels } from "./labels";
export { defaultChispaHomePalette, type ChispaHomePalette, type ScenePalette, type TimeOfDay } from "./theme";
export { ZONES, SCENE_WIDTH, SCENE_HEIGHT, zoneForStatus, placeAgents } from "./zones";
export type { ZoneId, SceneZone, PlacedAgent } from "./zones";
export { createMotion, stepMotion, motionSpeed, resolveWalkablePoint } from "./motion";
export type { AgentMotion, MotionObstacle } from "./motion";
export {
  CHISPAHOME_ASSET_MANIFEST,
  emptyVisualizerArt,
  loadVisualizerArt,
} from "./assets";
export type {
  ChispaHomeAssetManifest,
  GuestFrameGeometry,
  VisualizerArt,
} from "./assets";
