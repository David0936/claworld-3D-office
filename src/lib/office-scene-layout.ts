import type { OfficeZoneId } from "@/lib/openclaw-office";

type Vec2 = [number, number];
type Vec3 = [number, number, number];

export interface OfficeSceneZoneLayout {
  anchor: Vec3;
  labelAnchor: Vec3;
  surfaceSize: Vec2;
  clusterRadius: number;
}

const SCENE_CENTER_X = 100_190.17;
const SCENE_CENTER_Z = -10_393.12;
const SCENE_MIN_Y = 0;

export const OFFICE_MODEL_URL = "/office-assets/models/claworld-office-20250606-compressed.glb?v=20260720-2";

export const OFFICE_MODEL_TRANSFORM = {
  position: [-SCENE_CENTER_X, -SCENE_MIN_Y, -SCENE_CENTER_Z] as Vec3,
  scale: 1,
};

export const OFFICE_CAMERA = {
  position: [600, 16400, 19200] as Vec3,
  target: [0, 1200, -400] as Vec3,
};

export const OFFICE_SCENE_ZONE_LAYOUT: Record<OfficeZoneId, OfficeSceneZoneLayout> = {
  "research-bay": {
    anchor: normalizeOfficePoint([94_300, 40, -14_500]),
    labelAnchor: normalizeOfficePoint([94_300, 1_260, -14_500]),
    surfaceSize: [8_200, 6_400],
    clusterRadius: 1_650,
  },
  "content-studio": {
    anchor: normalizeOfficePoint([106_400, 40, -13_100]),
    labelAnchor: normalizeOfficePoint([106_400, 1_300, -13_100]),
    surfaceSize: [8_600, 8_200],
    clusterRadius: 1_900,
  },
  "command-deck": {
    anchor: normalizeOfficePoint([99_800, 40, -8_600]),
    labelAnchor: normalizeOfficePoint([99_800, 1_200, -8_600]),
    surfaceSize: [5_600, 4_400],
    clusterRadius: 1_250,
  },
  "outreach-dock": {
    anchor: normalizeOfficePoint([106_200, 40, -6_100]),
    labelAnchor: normalizeOfficePoint([106_200, 1_180, -6_100]),
    surfaceSize: [6_400, 4_600],
    clusterRadius: 1_400,
  },
  "rest-bay": {
    anchor: normalizeOfficePoint([91_600, 40, -6_000]),
    labelAnchor: normalizeOfficePoint([91_600, 1_120, -6_000]),
    surfaceSize: [5_400, 4_400],
    clusterRadius: 1_250,
  },
};

export function normalizeOfficePoint([x, y, z]: Vec3): Vec3 {
  return [x - SCENE_CENTER_X, y - SCENE_MIN_Y, z - SCENE_CENTER_Z];
}
