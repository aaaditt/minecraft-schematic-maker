import { createContext, useContext } from "react";
import type { VoxelBuild, Tool, VoxelBlock } from "./types";

export interface StoreState {
  build: VoxelBuild | null;
  activeTool: Tool;
  selectedBlock: string;
  yLevel: number;
  showLayerSlice: boolean;
  isGenerating: boolean;
  uploadedImages: File[];
  error: string | null;
}

export type StoreAction =
  | { type: "SET_BUILD"; build: VoxelBuild }
  | { type: "SET_TOOL"; tool: Tool }
  | { type: "SET_SELECTED_BLOCK"; blockId: string }
  | { type: "SET_Y_LEVEL"; y: number }
  | { type: "TOGGLE_LAYER_SLICE" }
  | { type: "SET_GENERATING"; value: boolean }
  | { type: "ADD_IMAGES"; files: File[] }
  | { type: "CLEAR_IMAGES" }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "REPLACE_BLOCK"; from: string; to: string }
  | { type: "ADD_BLOCK"; block: VoxelBlock }
  | { type: "REMOVE_BLOCK"; x: number; y: number; z: number }
  | { type: "ROTATE_BUILD"; axis: "x" | "y" | "z" }
  | { type: "MIRROR_BUILD"; axis: "x" | "y" | "z" }
  | { type: "SCALE_BUILD"; factor: number };

export const initialState: StoreState = {
  build: null,
  activeTool: "orbit",
  selectedBlock: "stone",
  yLevel: 0,
  showLayerSlice: false,
  isGenerating: false,
  uploadedImages: [],
  error: null,
};

function rotateBuild(build: VoxelBuild, axis: "x" | "y" | "z"): VoxelBuild {
  const blocks = build.blocks.map((b) => {
    switch (axis) {
      case "y":
        return { ...b, x: -b.z + build.size.z - 1, z: b.x };
      case "x":
        return { ...b, y: -b.z + build.size.z - 1, z: b.y };
      case "z":
        return { ...b, x: -b.y + build.size.y - 1, y: b.x };
    }
  });
  const size =
    axis === "y"
      ? { x: build.size.z, y: build.size.y, z: build.size.x }
      : axis === "x"
        ? { x: build.size.x, y: build.size.z, z: build.size.y }
        : { x: build.size.y, y: build.size.x, z: build.size.z };
  return { ...build, blocks, size };
}

function mirrorBuild(build: VoxelBuild, axis: "x" | "y" | "z"): VoxelBuild {
  const blocks = build.blocks.map((b) => {
    switch (axis) {
      case "x":
        return { ...b, x: build.size.x - 1 - b.x };
      case "y":
        return { ...b, y: build.size.y - 1 - b.y };
      case "z":
        return { ...b, z: build.size.z - 1 - b.z };
    }
  });
  return { ...build, blocks };
}

function scaleBuild(build: VoxelBuild, factor: number): VoxelBuild {
  const newBlocks: VoxelBlock[] = [];
  const seen = new Set<string>();

  for (const block of build.blocks) {
    const nx = Math.round(block.x * factor);
    const ny = Math.round(block.y * factor);
    const nz = Math.round(block.z * factor);

    for (let dx = 0; dx < Math.max(1, Math.round(factor)); dx++) {
      for (let dy = 0; dy < Math.max(1, Math.round(factor)); dy++) {
        for (let dz = 0; dz < Math.max(1, Math.round(factor)); dz++) {
          const key = `${nx + dx},${ny + dy},${nz + dz}`;
          if (!seen.has(key)) {
            seen.add(key);
            newBlocks.push({
              x: nx + dx,
              y: ny + dy,
              z: nz + dz,
              blockId: block.blockId,
            });
          }
        }
      }
    }
  }

  return {
    ...build,
    blocks: newBlocks,
    size: {
      x: Math.round(build.size.x * factor),
      y: Math.round(build.size.y * factor),
      z: Math.round(build.size.z * factor),
    },
  };
}

export function storeReducer(
  state: StoreState,
  action: StoreAction
): StoreState {
  switch (action.type) {
    case "SET_BUILD":
      return { ...state, build: action.build };
    case "SET_TOOL":
      return { ...state, activeTool: action.tool };
    case "SET_SELECTED_BLOCK":
      return { ...state, selectedBlock: action.blockId };
    case "SET_Y_LEVEL":
      return { ...state, yLevel: action.y };
    case "TOGGLE_LAYER_SLICE":
      return { ...state, showLayerSlice: !state.showLayerSlice };
    case "SET_GENERATING":
      return { ...state, isGenerating: action.value };
    case "ADD_IMAGES":
      return {
        ...state,
        uploadedImages: [...state.uploadedImages, ...action.files],
      };
    case "CLEAR_IMAGES":
      return { ...state, uploadedImages: [] };
    case "SET_ERROR":
      return { ...state, error: action.error };
    case "REPLACE_BLOCK": {
      if (!state.build) return state;
      const blocks = state.build.blocks.map((b) =>
        b.blockId === action.from ? { ...b, blockId: action.to } : b
      );
      const palette = [...new Set(blocks.map((b) => b.blockId))];
      return { ...state, build: { ...state.build, blocks, palette } };
    }
    case "ADD_BLOCK": {
      if (!state.build) return state;
      const exists = state.build.blocks.some(
        (b) =>
          b.x === action.block.x &&
          b.y === action.block.y &&
          b.z === action.block.z
      );
      if (exists) return state;
      const blocks = [...state.build.blocks, action.block];
      const palette = [...new Set(blocks.map((b) => b.blockId))];
      const size = {
        x: Math.max(state.build.size.x, action.block.x + 1),
        y: Math.max(state.build.size.y, action.block.y + 1),
        z: Math.max(state.build.size.z, action.block.z + 1),
      };
      return { ...state, build: { ...state.build, blocks, palette, size } };
    }
    case "REMOVE_BLOCK": {
      if (!state.build) return state;
      const blocks = state.build.blocks.filter(
        (b) =>
          !(b.x === action.x && b.y === action.y && b.z === action.z)
      );
      const palette = [...new Set(blocks.map((b) => b.blockId))];
      return { ...state, build: { ...state.build, blocks, palette } };
    }
    case "ROTATE_BUILD": {
      if (!state.build) return state;
      return { ...state, build: rotateBuild(state.build, action.axis) };
    }
    case "MIRROR_BUILD": {
      if (!state.build) return state;
      return { ...state, build: mirrorBuild(state.build, action.axis) };
    }
    case "SCALE_BUILD": {
      if (!state.build) return state;
      return { ...state, build: scaleBuild(state.build, action.factor) };
    }
    default:
      return state;
  }
}

export const StoreContext = createContext<{
  state: StoreState;
  dispatch: React.Dispatch<StoreAction>;
}>({ state: initialState, dispatch: () => {} });

export function useStore() {
  return useContext(StoreContext);
}
