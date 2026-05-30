# Minecraft Blueprint Generator — Design Spec

## Overview

A web-based tool that converts reference images of real-world structures into Minecraft build blueprints. Users upload images, an AI generates a voxel model mapped to real Minecraft blocks, and the user previews/edits in a 3D studio workspace before exporting to Litematica format and layer-by-layer instructions.

## Workflow

1. **Upload** — User drops one or more reference images of a structure
2. **Generate** — Claude Vision API analyzes images, produces a 3D voxel representation using real Minecraft blocks matched by color
3. **Edit & Refine** — User inspects the build in a free-orbit 3D viewer, uses editing tools (block swap, resize, paint, etc.), and can send follow-up AI prompts or additional images to iteratively modify the build
4. **Export** — Once satisfied, user exports to `.litematic` (Litematica hologram), layer-by-layer blueprint, and materials list

## Studio Workspace Layout

- **Top bar** — Project name, MC version selector, AI Prompt button, Export dropdown
- **Left toolbar** — Select, Paint, Eraser, Resize, Fill, Mirror, Orbit, Pan tools
- **Center viewport** — 3D voxel renderer with free camera orbit/zoom/pan, Y-level slider on the right edge, axis indicator
- **Right panel** — Tabbed: Blocks (searchable palette grid), Materials (block counts), Images (uploaded references)
- **Bottom prompt bar** — Text input for AI modification prompts + image drop zone, paperclip for file attach

## Editing Tools

1. **Block Swap** — Select a block type, replace all instances with another block
2. **Resize/Scale** — Scale entire build (0.5x–3x) with voxel resampling
3. **Free Camera** — Full 360° orbit, scroll zoom, right-click pan
4. **Layer Slicer** — Y-level slider to isolate and inspect individual horizontal layers
5. **Paint/Erase** — Place or remove individual blocks by clicking
6. **Rotate/Mirror** — Flip or rotate the build 90° on any axis
7. **AI Modify** — Type prompts ("make the roof steeper", "add a balcony") or upload more images; AI modifies the existing voxel model
8. **Color Themes** — AI suggests alternative block palettes

## Export Formats

- **`.litematic`** — Litematica mod schematic file with NBT encoding. Loads as hologram overlay in-game for block-by-block placement guidance.
- **Layer Blueprint** — Layer-by-layer 2D grid views showing which block goes at each (x, z) position for every Y level.
- **Materials List** — Complete block inventory with counts, organized by category.

## Technical Architecture

### Frontend
- Next.js 15 with App Router
- React Three Fiber + Three.js for 3D rendering
- InstancedMesh for 20K+ block performance (single draw call per block type)
- Tailwind CSS for UI
- Client-side state management with React state/context

### AI Pipeline
- Claude Vision API (claude-sonnet-4-6 or claude-opus-4-6) for image analysis
- Prompt: analyze structure → output JSON voxel grid with block types
- Iterative refinement: subsequent prompts modify the existing voxel data
- Color-distance matching: map AI-described colors to nearest Minecraft block

### Block Data
- Extracted from Minecraft 1.21.11 JAR at `C:\Users\aadit\AppData\Roaming\.minecraft`
- 578 building blocks with average RGB colors
- 578 block textures (16×16 PNGs) served from `/public/textures/`
- Version-aware: can re-extract for other installed versions

### Litematica Export
- Client-side NBT encoder (no server needed)
- Follows Litematica `.litematic` format: NBT compound with regions, block state palette, and packed block data
- Compressed with gzip

### Performance Targets
- 20K+ blocks at 60fps using InstancedMesh
- Chunked AI generation for very large builds
- Texture atlas for efficient GPU memory usage

## Data Model

```typescript
interface VoxelBuild {
  name: string;
  version: string; // e.g., "1.21.11"
  size: { x: number; y: number; z: number };
  blocks: VoxelBlock[];
  palette: string[]; // unique block types used
}

interface VoxelBlock {
  x: number;
  y: number;
  z: number;
  blockId: string; // e.g., "iron_block", "quartz_block"
}
```

## Scope Boundaries

**In scope:** Image upload, AI voxel generation, 3D preview with editing, iterative AI refinement, Litematica export, layer blueprint, materials list, MC 1.21.11 block support.

**Out of scope (for now):** Multi-version switching UI, collaborative editing, undo/redo history, schematic import, WorldEdit format, direct Minecraft world injection, mobile layout.
