"use client";

import { Suspense, useDeferredValue, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls, PerspectiveCamera, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import styles from "@/components/OfficeScene3D.module.css";
import {
  OFFICE_CAMERA,
  OFFICE_MODEL_TRANSFORM,
  OFFICE_MODEL_URL,
  OFFICE_SCENE_ZONE_LAYOUT,
} from "@/lib/office-scene-layout";
import type { OfficeAgentPresence, OfficeZoneId, OfficeZonePresence } from "@/lib/openclaw-office";

interface Props {
  zones: OfficeZonePresence[];
  selectedZoneId: OfficeZoneId | null;
  onSelectZone: (zoneId: OfficeZoneId) => void;
}

const STATUS_COLORS: Record<OfficeAgentPresence["status"], string> = {
  busy: "#c90000",
  online: "#c90000",
  idle: "#1f1f1f",
  offline: "#71798a",
};

const STATUS_PRIORITY: Record<OfficeAgentPresence["status"], number> = {
  busy: 0,
  online: 1,
  idle: 2,
  offline: 3,
};

const FLOOR_GUIDE_PATHS: Array<Array<[number, number]>> = [
  [
    [-11_500, -2_450],
    [-7_800, -2_050],
    [-4_300, -1_650],
    [-800, -1_900],
    [2_800, -2_500],
    [6_600, -2_150],
    [10_600, -900],
  ],
  [
    [11_200, 4_900],
    [8_400, 4_250],
    [5_700, 3_100],
    [3_400, 2_450],
    [1_700, 3_350],
    [900, 5_400],
    [300, 7_000],
  ],
];

function sortAgentsByStatus(agents: OfficeAgentPresence[]) {
  return [...agents].sort(
    (a, b) =>
      STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] ||
      a.name.localeCompare(b.name, "en"),
  );
}

function tuneMaterial(material: THREE.Material) {
  if (!(material instanceof THREE.MeshStandardMaterial)) {
    return;
  }

  material.envMapIntensity = 0;
  material.dithering = true;

  if (material.name === "White Matte") {
    material.color.set("#d9d9d5");
    material.metalness = 0;
    material.roughness = 0.92;
  }

  material.needsUpdate = true;
}

function prepareScene(scene: THREE.Object3D) {
  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }

    if (Array.isArray(node.material)) {
      node.material.forEach((entry) => tuneMaterial(entry));
      return;
    }

    tuneMaterial(node.material);
  });

  return scene;
}

function getAgentOffset(index: number, total: number, radius: number) {
  const firstRingCount = Math.min(Math.max(total, 1), 6);
  const secondRingCount = Math.max(Math.min(total - firstRingCount, 6), 0);
  const isOuterRing = index >= firstRingCount && secondRingCount > 0;
  const ringIndex = isOuterRing ? index - firstRingCount : index;
  const ringCount = isOuterRing ? secondRingCount : firstRingCount;
  const ringRadius = isOuterRing ? radius : radius * 0.58;
  const angle = (ringIndex / ringCount) * Math.PI * 2 - Math.PI / 2;

  return [
    Math.cos(angle) * ringRadius,
    isOuterRing ? 58 : ringIndex % 2 === 0 ? 0 : 34,
    Math.sin(angle) * ringRadius * 0.74,
  ] as const;
}

function OfficeLightingRig() {
  return (
    <>
      <Environment frames={1} resolution={128}>
        <Lightformer
          color="#ffffff"
          form="rect"
          intensity={0.82}
          position={[0, 9200, 7200]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[16000, 1200, 1]}
        />
      </Environment>

      <ambientLight intensity={0.42} />
      <hemisphereLight intensity={0.34} color="#ffffff" groundColor="#c7c7c2" />
      <directionalLight color="#ffffff" intensity={1.38} position={[-7600, 10800, 8400]} />
      <directionalLight color="#f5f5f2" intensity={0.4} position={[8200, 5200, -4200]} />
    </>
  );
}

function OfficeFloorGuide({ points }: { points: Array<[number, number]> }) {
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        points.map(([x, z]) => new THREE.Vector3(x, 12, z)),
        false,
        "catmullrom",
        0.38,
      ),
    [points],
  );

  return (
    <mesh>
      <tubeGeometry args={[curve, 96, 46, 8, false]} />
      <meshStandardMaterial color="#9d9d99" metalness={0} roughness={0.88} />
    </mesh>
  );
}

function OfficeFloorFoundation() {
  return (
    <group>
      <mesh position={[0, -45, 0]}>
        <boxGeometry args={[25_080, 80, 15_080]} />
        <meshStandardMaterial color="#d8d8d4" metalness={0} roughness={0.94} />
      </mesh>

      {FLOOR_GUIDE_PATHS.map((points, index) => (
        <OfficeFloorGuide key={index} points={points} />
      ))}
    </group>
  );
}

function OfficeModelMesh() {
  const gltf = useGLTF(OFFICE_MODEL_URL) as { scene: THREE.Object3D };
  const model = useMemo(() => prepareScene(gltf.scene), [gltf.scene]);

  return (
    <group position={OFFICE_MODEL_TRANSFORM.position} scale={OFFICE_MODEL_TRANSFORM.scale}>
      <primitive object={model} dispose={null} />
    </group>
  );
}

function OfficeZoneLayer({
  zone,
  selected,
  onSelect,
}: {
  zone: OfficeZonePresence;
  selected: boolean;
  onSelect: (zoneId: OfficeZoneId) => void;
}) {
  const layout = OFFICE_SCENE_ZONE_LAYOUT[zone.id];
  const visibleAgents = useMemo(() => sortAgentsByStatus(zone.agents).slice(0, 2), [zone.agents]);

  return (
    <group>
      <group position={layout.anchor}>
        {zone.agents.map((agent, index) => {
          const [offsetX, offsetY, offsetZ] = getAgentOffset(index, zone.agents.length, layout.clusterRadius);
          const color = STATUS_COLORS[agent.status];

          return (
            <mesh key={agent.id} position={[offsetX, 110 + offsetY, offsetZ]}>
              <sphereGeometry args={[selected ? 118 : 92, 20, 20]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 0.9 : 0.45} />
            </mesh>
          );
        })}
      </group>

      <Html position={layout.labelAnchor} center>
        <button
          className={`${styles.zoneMarker} ${selected ? styles.zoneMarkerActive : ""}`}
          onClick={() => onSelect(zone.id)}
          onFocus={() => onSelect(zone.id)}
          onMouseEnter={() => onSelect(zone.id)}
          type="button"
        >
          <div className={styles.zoneMarkerHeader}>
            <span className={styles.zoneMarkerTitle}>{zone.label}</span>
            <span className={styles.zoneMarkerCount}>
              {zone.activeCount}/{zone.agentCount}
            </span>
          </div>

          <div className={styles.zoneMarkerStream}>
            {visibleAgents.length > 0 ? (
              visibleAgents.map((agent) => (
                <div className={styles.zoneMarkerLine} key={agent.id}>
                  <span className={styles.zoneMarkerDot} style={{ backgroundColor: STATUS_COLORS[agent.status] }} />
                  <span className={styles.zoneMarkerName}>{agent.name}</span>
                  <span className={styles.zoneMarkerFocus}>{agent.currentFocus}</span>
                </div>
              ))
            ) : (
              <div className={styles.zoneMarkerEmpty}>当前没有龙虾在这里活动。</div>
            )}
          </div>
        </button>
      </Html>
    </group>
  );
}

export function OfficeScene3D({ zones, selectedZoneId, onSelectZone }: Props) {
  const deferredSelectedZoneId = useDeferredValue(selectedZoneId);
  const sceneZones = useMemo(() => {
    const occupiedZones = zones.filter((zone) => zone.agentCount > 0);
    return occupiedZones.length > 0 ? occupiedZones : zones;
  }, [zones]);

  return (
    <div className={styles.sceneRoot}>
      <div className={styles.interactionHint}>拖动旋转 · 滚轮缩放 · 点击区域查看团队</div>

      <Canvas
        className={styles.canvas}
        dpr={[1, 1.25]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
        }}
      >
        <color attach="background" args={["#f3f3ef"]} />

        <PerspectiveCamera makeDefault far={120000} fov={34} near={10} position={OFFICE_CAMERA.position} />
        <OfficeLightingRig />

        <Suspense fallback={null}>
          <OfficeFloorFoundation />
          <OfficeModelMesh />
        </Suspense>

        {sceneZones.map((zone) => (
          <OfficeZoneLayer
            key={zone.id}
            onSelect={onSelectZone}
            selected={zone.id === deferredSelectedZoneId}
            zone={zone}
          />
        ))}

        <OrbitControls
          enablePan={false}
          maxDistance={31000}
          maxPolarAngle={Math.PI / 2.18}
          minDistance={10500}
          minPolarAngle={Math.PI / 4.8}
          target={OFFICE_CAMERA.target}
        />
      </Canvas>
    </div>
  );
}

useGLTF.preload(OFFICE_MODEL_URL);
