"use client";

import { useRef, useMemo, useEffect, useCallback } from "react";
import { Canvas, useThree, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { getBlockColor } from "@/lib/block-registry";

function VoxelMesh() {
  const { state, dispatch } = useStore();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const controlsRef = useRef<{ enabled: boolean } | null>(null);

  const visibleBlocks = useMemo(() => {
    if (!state.build) return [];
    if (!state.showLayerSlice) return state.build.blocks;
    return state.build.blocks.filter((b) => b.y === state.yLevel);
  }, [state.build, state.showLayerSlice, state.yLevel]);

  const blocksByType = useMemo(() => {
    const map = new Map<string, { x: number; y: number; z: number }[]>();
    for (const block of visibleBlocks) {
      const list = map.get(block.blockId) ?? [];
      list.push({ x: block.x, y: block.y, z: block.z });
      map.set(block.blockId, list);
    }
    return map;
  }, [visibleBlocks]);

  const handleBlockClick = useCallback(
    (blockId: string, instanceId: number, event: ThreeEvent<MouseEvent>) => {
      if (state.activeTool === "orbit" || state.activeTool === "pan") return;
      event.stopPropagation();

      const positions = blocksByType.get(blockId);
      if (!positions || instanceId >= positions.length) return;
      const pos = positions[instanceId];

      switch (state.activeTool) {
        case "erase":
          dispatch({ type: "REMOVE_BLOCK", x: pos.x, y: pos.y, z: pos.z });
          break;

        case "paint":
          if (state.selectedBlock && state.selectedBlock !== blockId) {
            dispatch({ type: "REMOVE_BLOCK", x: pos.x, y: pos.y, z: pos.z });
            dispatch({
              type: "ADD_BLOCK",
              block: { x: pos.x, y: pos.y, z: pos.z, blockId: state.selectedBlock },
            });
          }
          break;

        case "select":
          dispatch({ type: "SET_SELECTED_BLOCK", blockId });
          break;

        case "fill": {
          if (!state.build) break;
          const targetBlock = blockId;
          const fillBlock = state.selectedBlock;
          if (targetBlock === fillBlock) break;
          dispatch({ type: "REPLACE_BLOCK", from: targetBlock, to: fillBlock });
          break;
        }
      }
    },
    [state.activeTool, state.selectedBlock, state.build, blocksByType, dispatch]
  );

  const handleBlockRightClick = useCallback(
    (blockId: string, instanceId: number, event: ThreeEvent<MouseEvent>) => {
      if (state.activeTool === "orbit" || state.activeTool === "pan") return;
      event.stopPropagation();

      const positions = blocksByType.get(blockId);
      if (!positions || instanceId >= positions.length) return;
      const pos = positions[instanceId];

      // Right-click places a block on the clicked face
      if (state.activeTool === "paint" && event.face) {
        const normal = event.face.normal;
        const newPos = {
          x: pos.x + Math.round(normal.x),
          y: pos.y + Math.round(normal.y),
          z: pos.z + Math.round(normal.z),
        };
        dispatch({
          type: "ADD_BLOCK",
          block: { ...newPos, blockId: state.selectedBlock },
        });
      }
    },
    [state.activeTool, state.selectedBlock, blocksByType, dispatch]
  );

  return (
    <>
      {Array.from(blocksByType.entries()).map(([blockId, positions]) => (
        <BlockTypeInstances
          key={blockId}
          blockId={blockId}
          positions={positions}
          dummy={dummy}
          onClick={(instanceId, e) => handleBlockClick(blockId, instanceId, e)}
          onContextMenu={(instanceId, e) =>
            handleBlockRightClick(blockId, instanceId, e)
          }
        />
      ))}
    </>
  );
}

function BlockTypeInstances({
  blockId,
  positions,
  dummy,
  onClick,
  onContextMenu,
}: {
  blockId: string;
  positions: { x: number; y: number; z: number }[];
  dummy: THREE.Object3D;
  onClick: (instanceId: number, event: ThreeEvent<MouseEvent>) => void;
  onContextMenu: (instanceId: number, event: ThreeEvent<MouseEvent>) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [r, g, b] = getBlockColor(blockId);

  const color = useMemo(() => new THREE.Color(r, g, b), [r, g, b]);

  useEffect(() => {
    if (!meshRef.current) return;
    for (let i = 0; i < positions.length; i++) {
      const pos = positions[i];
      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [positions, dummy]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, positions.length]}
      onClick={(e) => {
        if (e.instanceId !== undefined) onClick(e.instanceId, e);
      }}
      onContextMenu={(e) => {
        if (e.instanceId !== undefined) onContextMenu(e.instanceId, e);
      }}
    >
      <boxGeometry args={[0.98, 0.98, 0.98]} />
      <meshStandardMaterial color={color} roughness={0.8} metalness={0.1} />
    </instancedMesh>
  );
}

function CameraSetup() {
  const { camera } = useThree();
  const { state } = useStore();

  useEffect(() => {
    if (state.build) {
      const { x, y, z } = state.build.size;
      const maxDim = Math.max(x, y, z);
      camera.position.set(maxDim * 1.2, maxDim * 0.8, maxDim * 1.2);
      camera.lookAt(x / 2, y / 2, z / 2);
    }
  }, [state.build, camera]);

  return null;
}

function SceneContent() {
  const { state } = useStore();
  const controlsRef = useRef<any>(null);

  const center = useMemo(() => {
    if (!state.build) return [0, 0, 0] as [number, number, number];
    return [
      state.build.size.x / 2,
      0,
      state.build.size.z / 2,
    ] as [number, number, number];
  }, [state.build]);

  const isEditTool =
    state.activeTool === "paint" ||
    state.activeTool === "erase" ||
    state.activeTool === "fill" ||
    state.activeTool === "select";

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[50, 80, 50]} intensity={0.8} castShadow />
      <directionalLight position={[-30, 40, -30]} intensity={0.3} />

      <CameraSetup />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={
          state.build
            ? new THREE.Vector3(
                state.build.size.x / 2,
                state.build.size.y / 2,
                state.build.size.z / 2
              )
            : new THREE.Vector3(0, 0, 0)
        }
        enableDamping
        dampingFactor={0.1}
        minDistance={5}
        maxDistance={500}
        enableRotate={!isEditTool || state.activeTool === "select"}
        enablePan={state.activeTool === "pan" || !isEditTool}
        mouseButtons={{
          LEFT: isEditTool ? undefined : THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: isEditTool ? undefined : THREE.MOUSE.PAN,
        }}
      />

      <Grid
        position={center}
        args={[200, 200]}
        cellSize={1}
        cellColor="#333355"
        sectionSize={10}
        sectionColor="#444466"
        fadeDistance={100}
        infiniteGrid
      />

      <VoxelMesh />
    </>
  );
}

export default function VoxelRenderer() {
  return (
    <div className="w-full h-full bg-[#0a0a1a]">
      <Canvas
        camera={{ fov: 60, near: 0.1, far: 1000, position: [20, 15, 20] }}
        gl={{ antialias: true }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <SceneContent />
      </Canvas>
    </div>
  );
}
