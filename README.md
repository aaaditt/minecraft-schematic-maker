# ⛏ Minecraft Blueprint Generator

Turn real-world reference images into detailed Minecraft builds — complete with 3D preview, block-level editing, and Litematica export.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![Three.js](https://img.shields.io/badge/Three.js-r170-blue?logo=three.js)
![Claude API](https://img.shields.io/badge/Claude-Sonnet_4.6-orange?logo=anthropic)
![Minecraft](https://img.shields.io/badge/Minecraft-1.21.11-green)

## What It Does

1. **Upload** reference images of any structure (buildings, monuments, houses)
2. **AI analyzes** the image using Claude Vision and generates a voxel blueprint with real Minecraft blocks
3. **Preview** the build in an interactive 3D studio with free camera orbit
4. **Edit** blocks directly — paint, erase, fill, rotate, mirror, scale
5. **Export** to Litematica `.litematic` format for importing into Minecraft

## Features

### AI-Powered Generation
- Upload one or more reference images of real-world structures
- Claude Vision analyzes architecture, materials, and proportions
- Maps real materials to their closest Minecraft block equivalents (578 blocks from MC 1.21.11)
- Iterative refinement — upload more images or describe modifications to refine the build

### 3D Studio Workspace
- **InstancedMesh rendering** — handles 20,000+ blocks at 60fps by batching draw calls per block type
- **Free camera** — orbit, pan, and zoom from any angle
- **Layer slicer** — view one Y-level at a time, perfect for building layer-by-layer in Minecraft

### Block-Level Editing Tools
| Tool | Action |
|------|--------|
| 🔍 Select | Click a block to pick its type |
| 🎨 Paint | Left-click to replace block type, right-click to place on adjacent face |
| 🧹 Erase | Click to remove a block |
| 🪣 Fill | Click a block to replace ALL blocks of that type |
| 🔧 Transform | Rotate (90° on any axis), Mirror, Scale (0.5x / 2x) |

### Export Options
- **Litematica** (`.litematic`) — import directly into Minecraft with the Litematica mod
- **Layer Blueprint** — HTML file with color-coded grid for each Y-level, with block legends
- **Materials List** — text file with exact block counts for gathering resources

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| 3D Rendering | React Three Fiber + Three.js |
| AI | Anthropic Claude API (claude-sonnet-4-6 with Vision) |
| State | React Context + useReducer |
| Styling | Tailwind CSS v4 |
| Block Data | 578 blocks extracted from Minecraft 1.21.11 JAR |
| Export | Custom NBT encoder + gzip for Litematica format |

## Getting Started

### Prerequisites
- Node.js 20+
- An [Anthropic API key](https://console.anthropic.com/) with credits

### Installation

```bash
git clone https://github.com/aaaditt/minecraft-schematic-maker.git
cd minecraft-schematic-maker
npm install
```

### Configuration

Create a `.env.local` file in the project root:

```
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Try Without API Key

Click **"or load a demo build to explore tools"** on the welcome screen to load a sample cottage and test all editing tools without needing API credits.

## Project Structure

```
src/
├── app/
│   ├── api/generate/route.ts   # Claude Vision API endpoint
│   ├── page.tsx                 # Main studio layout
│   ├── layout.tsx               # Root layout
│   └── globals.css              # Dark theme styles
├── components/
│   ├── VoxelRenderer.tsx        # 3D viewport (React Three Fiber)
│   ├── Toolbar.tsx              # Left tool panel
│   ├── RightPanel.tsx           # Block palette, materials, images
│   ├── TopBar.tsx               # Header with export dropdown
│   ├── PromptBar.tsx            # Bottom input with image attach
│   ├── LayerSlider.tsx          # Y-level range slider
│   └── WelcomeScreen.tsx        # Drag-drop + demo build
├── lib/
│   ├── types.ts                 # Core type definitions
│   ├── store.ts                 # State management (Context + Reducer)
│   ├── block-registry.ts        # Block color lookup and search
│   ├── nbt.ts                   # NBT binary encoder
│   ├── litematic.ts             # Litematica file generator
│   └── blueprint.ts             # Layer blueprint & materials export
├── data/
│   └── blocks-1.21.11.json      # 578 blocks with RGB colors
└── public/textures/             # 578 block texture PNGs (16x16)
```

## How It Works

### AI Pipeline
1. User uploads reference images and/or types a text prompt
2. Images are base64-encoded and sent to Claude claude-sonnet-4-6 with Vision
3. The system prompt includes all 578 available block names and output format
4. Claude returns JSON with block positions `{x, y, z, blockId}` for each voxel
5. Block IDs are validated against the registry; unknown blocks fall back to closest RGB match
6. The build is rendered in the 3D viewport using InstancedMesh

### Performance
The key to rendering 20K+ blocks at 60fps is **InstancedMesh grouping**:
- Blocks are grouped by type (e.g., all `stone` blocks together)
- Each group renders as a single `InstancedMesh` with one draw call
- Result: O(block_types) draw calls instead of O(total_blocks)
- A 20K-block build with 50 block types = 50 draw calls instead of 20,000

### Litematica Export
The export pipeline implements the NBT (Named Binary Tag) format:
1. Build a block state palette (unique block types)
2. Pack block indices into a long array with variable bit-width encoding
3. Write the NBT structure with Metadata, Regions, and BlockStates
4. Gzip compress the entire payload
5. Trigger browser download of the `.litematic` file

## License

MIT
