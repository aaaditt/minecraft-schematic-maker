"use client";

import { useRef } from "react";
import { useStore } from "@/lib/store";
import type { VoxelBuild, VoxelBlock } from "@/lib/types";

function generateDemoBuild(): VoxelBuild {
  const blocks: VoxelBlock[] = [];

  // Floor: oak_planks 8x8
  for (let x = 0; x < 8; x++)
    for (let z = 0; z < 8; z++)
      blocks.push({ x, y: 0, z, blockId: "oak_planks" });

  // Walls: 4 high, cobblestone
  for (let y = 1; y <= 4; y++) {
    for (let x = 0; x < 8; x++) {
      blocks.push({ x, y, z: 0, blockId: "cobblestone" });
      blocks.push({ x, y, z: 7, blockId: "cobblestone" });
    }
    for (let z = 1; z < 7; z++) {
      blocks.push({ x: 0, y, z, blockId: "cobblestone" });
      blocks.push({ x: 7, y, z, blockId: "cobblestone" });
    }
  }

  // Windows: glass_pane at y=2,3 on front/back walls
  for (const z of [0, 7]) {
    for (const x of [2, 3, 4, 5]) {
      for (const y of [2, 3]) {
        const idx = blocks.findIndex(
          (b) => b.x === x && b.y === y && b.z === z
        );
        if (idx !== -1) blocks[idx] = { x, y, z, blockId: "glass_pane" };
      }
    }
  }

  // Door: oak_door at front wall
  for (const y of [1, 2]) {
    const idx = blocks.findIndex(
      (b) => b.x === 3 && b.y === y && b.z === 0
    );
    if (idx !== -1) blocks[idx] = { x: 3, y, z: 0, blockId: "oak_door" };
    const idx2 = blocks.findIndex(
      (b) => b.x === 4 && b.y === y && b.z === 0
    );
    if (idx2 !== -1) blocks[idx2] = { x: 4, y, z: 0, blockId: "oak_door" };
  }

  // Roof: spruce planks, triangular
  for (let row = 0; row < 4; row++) {
    for (let z = 0; z < 8; z++) {
      blocks.push({ x: row, y: 5 + row, z, blockId: "spruce_planks" });
      blocks.push({ x: 7 - row, y: 5 + row, z, blockId: "spruce_planks" });
    }
  }
  // Roof ridge
  for (let z = 0; z < 8; z++)
    blocks.push({ x: 3, y: 8, z, blockId: "dark_oak_planks" });
  for (let z = 0; z < 8; z++)
    blocks.push({ x: 4, y: 8, z, blockId: "dark_oak_planks" });

  // Chimney
  for (let y = 5; y <= 9; y++)
    blocks.push({ x: 7, y, z: 1, blockId: "stone_bricks" });

  const palette = [...new Set(blocks.map((b) => b.blockId))];
  return {
    name: "Demo Cottage",
    version: "1.21.11",
    size: { x: 8, y: 10, z: 8 },
    blocks,
    palette,
  };
}

const DEMO_BUILD = generateDemoBuild();

export default function WelcomeScreen() {
  const { state, dispatch } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (state.build) return null;

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      dispatch({ type: "ADD_IMAGES", files: Array.from(e.target.files) });
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length > 0) {
      dispatch({ type: "ADD_IMAGES", files });
    }
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center z-20 bg-[#0a0a1a]/80 backdrop-blur-sm">
      <div className="text-center max-w-md">
        <div className="text-5xl mb-4">⛏</div>
        <h1 className="text-2xl font-bold text-white mb-2">
          Minecraft Blueprint Generator
        </h1>
        <p className="text-gray-400 text-sm mb-6">
          Upload reference images of any structure and AI will convert it into a
          Minecraft build with real blocks, layer-by-layer instructions, and
          Litematica export.
        </p>

        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-700 hover:border-blue-500 rounded-xl p-8 cursor-pointer transition-colors group"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="hidden"
          />
          <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">
            📸
          </div>
          <p className="text-gray-300 text-sm font-medium">
            Drop reference images here
          </p>
          <p className="text-gray-500 text-xs mt-1">
            or click to browse • PNG, JPG, WEBP
          </p>
        </div>

        {state.uploadedImages.length > 0 && (
          <div className="mt-4">
            <div className="flex gap-2 justify-center flex-wrap mb-3">
              {state.uploadedImages.map((file, i) => (
                <div
                  key={i}
                  className="w-16 h-16 rounded-lg overflow-hidden border border-gray-700"
                >
                  <img
                    src={URL.createObjectURL(file)}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mb-3">
              Now describe what you want in the prompt bar below, or just hit
              Send to auto-generate.
            </p>
          </div>
        )}

        <p className="text-gray-600 text-xs mt-4">
          Or use the prompt bar below to describe what you want to build
        </p>

        <button
          onClick={() => dispatch({ type: "SET_BUILD", build: DEMO_BUILD })}
          className="mt-4 text-xs text-blue-400 hover:text-blue-300 underline underline-offset-2"
        >
          or load a demo build to explore tools
        </button>
      </div>
    </div>
  );
}
