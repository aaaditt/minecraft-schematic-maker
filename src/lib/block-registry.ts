import type { BlockInfo, BlockRegistry } from "./types";
import blockData from "@/data/blocks-1.21.11.json";

const registry = blockData as BlockRegistry;

export function getAllBlocks(): Record<string, BlockInfo> {
  return registry.blocks;
}

export function getBlockColor(blockId: string): [number, number, number] {
  const block = registry.blocks[blockId];
  if (!block) return [0.5, 0.5, 0.5];
  return [block.r / 255, block.g / 255, block.b / 255];
}

export function getBlockHex(blockId: string): string {
  return registry.blocks[blockId]?.hex ?? "#808080";
}

export function getBlockNames(): string[] {
  return Object.keys(registry.blocks).sort();
}

export function searchBlocks(query: string): string[] {
  const q = query.toLowerCase();
  return getBlockNames().filter((name) => name.includes(q));
}

export function findClosestBlock(
  r: number,
  g: number,
  b: number
): string {
  let bestMatch = "stone";
  let bestDist = Infinity;

  for (const [name, info] of Object.entries(registry.blocks)) {
    const dr = r - info.r;
    const dg = g - info.g;
    const db = b - info.b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      bestMatch = name;
    }
  }

  return bestMatch;
}

export function formatBlockName(blockId: string): string {
  return blockId
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function getTextureUrl(blockId: string): string {
  return `/textures/${blockId}.png`;
}

export function getMaterialsList(
  blocks: { blockId: string }[]
): { blockId: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const block of blocks) {
    counts.set(block.blockId, (counts.get(block.blockId) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([blockId, count]) => ({ blockId, count }))
    .sort((a, b) => b.count - a.count);
}
