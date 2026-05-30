import type { VoxelBuild } from "./types";
import { formatBlockName, getBlockHex, getMaterialsList } from "./block-registry";

export function exportBlueprint(
  build: VoxelBuild,
  format: "blueprint" | "materials"
) {
  if (format === "materials") {
    exportMaterialsList(build);
  } else {
    exportLayerBlueprint(build);
  }
}

function exportMaterialsList(build: VoxelBuild) {
  const materials = getMaterialsList(build.blocks);
  const total = materials.reduce((sum, m) => sum + m.count, 0);

  let text = `# Materials List — ${build.name}\n`;
  text += `# Version: ${build.version}\n`;
  text += `# Size: ${build.size.x}×${build.size.y}×${build.size.z}\n`;
  text += `# Total Blocks: ${total.toLocaleString()}\n\n`;
  text += `${"Block".padEnd(30)} ${"Count".padStart(8)}\n`;
  text += `${"-".repeat(30)} ${"-".repeat(8)}\n`;

  for (const { blockId, count } of materials) {
    text += `${formatBlockName(blockId).padEnd(30)} ${count.toString().padStart(8)}\n`;
  }

  downloadText(text, `${build.name}_materials.txt`);
}

function exportLayerBlueprint(build: VoxelBuild) {
  let html = `<!DOCTYPE html>
<html>
<head>
  <title>Layer Blueprint — ${build.name}</title>
  <style>
    body { font-family: monospace; background: #1a1a2e; color: #ccc; padding: 20px; }
    h1 { color: #4ade80; }
    h2 { color: #60a5fa; margin-top: 30px; }
    .layer { display: inline-block; margin: 10px 0; }
    .row { display: flex; }
    .cell { width: 20px; height: 20px; border: 1px solid #333; font-size: 6px; display: flex; align-items: center; justify-content: center; }
    .empty { background: transparent; border-color: #222; }
    .legend { margin-top: 10px; display: flex; flex-wrap: wrap; gap: 8px; }
    .legend-item { display: flex; align-items: center; gap: 4px; font-size: 11px; }
    .legend-color { width: 14px; height: 14px; border-radius: 2px; }
    .info { color: #888; margin-bottom: 20px; }
    @media print { body { background: white; color: black; } .cell { border-color: #ccc; } }
  </style>
</head>
<body>
  <h1>⛏ ${build.name}</h1>
  <p class="info">Version: ${build.version} | Size: ${build.size.x}×${build.size.y}×${build.size.z} | Blocks: ${build.blocks.length.toLocaleString()}</p>
`;

  const blockMap = new Map<string, string>();
  for (const block of build.blocks) {
    blockMap.set(`${block.x},${block.y},${block.z}`, block.blockId);
  }

  for (let y = 0; y < build.size.y; y++) {
    const layerBlocks = build.blocks.filter((b) => b.y === y);
    if (layerBlocks.length === 0) continue;

    html += `  <h2>Layer Y=${y} (${layerBlocks.length} blocks)</h2>\n`;
    html += `  <div class="layer">\n`;

    for (let z = 0; z < build.size.z; z++) {
      html += `    <div class="row">\n`;
      for (let x = 0; x < build.size.x; x++) {
        const blockId = blockMap.get(`${x},${y},${z}`);
        if (blockId) {
          const color = getBlockHex(blockId);
          html += `      <div class="cell" style="background:${color};" title="${formatBlockName(blockId)} (${x},${y},${z})"></div>\n`;
        } else {
          html += `      <div class="cell empty"></div>\n`;
        }
      }
      html += `    </div>\n`;
    }

    html += `  </div>\n`;

    const layerPalette = [...new Set(layerBlocks.map((b) => b.blockId))];
    html += `  <div class="legend">\n`;
    for (const blockId of layerPalette) {
      html += `    <div class="legend-item"><div class="legend-color" style="background:${getBlockHex(blockId)};"></div>${formatBlockName(blockId)}</div>\n`;
    }
    html += `  </div>\n`;
  }

  html += `</body></html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${build.name.replace(/\s+/g, "_")}_blueprint.html`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
