export interface VoxelBlock {
  x: number;
  y: number;
  z: number;
  blockId: string;
}

export interface VoxelBuild {
  name: string;
  version: string;
  size: { x: number; y: number; z: number };
  blocks: VoxelBlock[];
  palette: string[];
}

export interface BlockInfo {
  r: number;
  g: number;
  b: number;
  hex: string;
}

export interface BlockRegistry {
  version: string;
  totalBlocks: number;
  buildingBlocks: number;
  blocks: Record<string, BlockInfo>;
}

export type Tool =
  | "select"
  | "paint"
  | "erase"
  | "fill"
  | "orbit"
  | "pan";

export interface EditorState {
  activeTool: Tool;
  selectedBlock: string | null;
  yLevel: number;
  showLayerSlice: boolean;
  cameraMode: "orbit" | "pan";
}

export interface ExportFormat {
  type: "litematic" | "blueprint" | "materials";
  label: string;
  description: string;
}
