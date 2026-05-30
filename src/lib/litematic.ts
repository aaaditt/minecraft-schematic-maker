import type { VoxelBuild } from "./types";
import { NbtWriter, TAG_COMPOUND } from "./nbt";

function packBlockStates(
  blocks: { x: number; y: number; z: number; blockId: string }[],
  size: { x: number; y: number; z: number },
  palette: string[]
): [number, number][] {
  const paletteMap = new Map<string, number>();
  paletteMap.set("air", 0);
  for (let i = 0; i < palette.length; i++) {
    paletteMap.set(palette[i], i + 1);
  }

  const totalEntries = palette.length + 1;
  const bitsPerEntry = Math.max(2, Math.ceil(Math.log2(totalEntries)));
  const totalBlocks = size.x * size.y * size.z;
  const entriesPerLong = Math.floor(64 / bitsPerEntry);
  const longCount = Math.ceil(totalBlocks / entriesPerLong);

  const blockMap = new Map<string, number>();
  for (const block of blocks) {
    const paletteIndex = paletteMap.get(block.blockId) ?? 0;
    blockMap.set(`${block.x},${block.y},${block.z}`, paletteIndex);
  }

  const longs: [number, number][] = [];
  for (let longIdx = 0; longIdx < longCount; longIdx++) {
    let high = 0;
    let low = 0;

    for (let entryIdx = 0; entryIdx < entriesPerLong; entryIdx++) {
      const blockIdx = longIdx * entriesPerLong + entryIdx;
      if (blockIdx >= totalBlocks) break;

      const bx = blockIdx % size.x;
      const bz = Math.floor(blockIdx / size.x) % size.z;
      const by = Math.floor(blockIdx / (size.x * size.z));

      const value = blockMap.get(`${bx},${by},${bz}`) ?? 0;
      const bitOffset = entryIdx * bitsPerEntry;

      if (bitOffset < 32) {
        low |= (value << bitOffset) >>> 0;
        if (bitOffset + bitsPerEntry > 32) {
          high |= (value >>> (32 - bitOffset)) >>> 0;
        }
      } else {
        high |= (value << (bitOffset - 32)) >>> 0;
      }
    }

    longs.push([high, low]);
  }

  return longs;
}

export function exportLitematic(build: VoxelBuild) {
  const writer = new NbtWriter();

  writer.writeCompoundTag("", () => {
    writer.writeIntTag("MinecraftDataVersion", 4325);
    writer.writeIntTag("Version", 6);

    writer.writeCompoundTag("Metadata", () => {
      writer.writeStringTag("Author", "MC Blueprint Generator");
      writer.writeStringTag("Description", `Generated build: ${build.name}`);
      writer.writeStringTag("Name", build.name);
      writer.writeIntTag("RegionCount", 1);
      writer.writeLongTag("TimeCreated", 0, Math.floor(Date.now() / 1000));
      writer.writeLongTag("TimeModified", 0, Math.floor(Date.now() / 1000));
      writer.writeIntTag("TotalBlocks", build.blocks.length);
      writer.writeIntTag("TotalVolume", build.size.x * build.size.y * build.size.z);

      writer.writeCompoundTag("EnclosingSize", () => {
        writer.writeIntTag("x", build.size.x);
        writer.writeIntTag("y", build.size.y);
        writer.writeIntTag("z", build.size.z);
      });
    });

    writer.writeCompoundTag("Regions", () => {
      writer.writeCompoundTag(build.name, () => {
        writer.writeCompoundTag("Position", () => {
          writer.writeIntTag("x", 0);
          writer.writeIntTag("y", 0);
          writer.writeIntTag("z", 0);
        });

        writer.writeCompoundTag("Size", () => {
          writer.writeIntTag("x", build.size.x);
          writer.writeIntTag("y", build.size.y);
          writer.writeIntTag("z", build.size.z);
        });

        writer.writeListTag(
          "BlockStatePalette",
          TAG_COMPOUND,
          build.palette.length + 1,
          () => {
            writer.writeCompoundListElement(() => {
              writer.writeStringTag("Name", "minecraft:air");
            });
            for (const blockId of build.palette) {
              writer.writeCompoundListElement(() => {
                writer.writeStringTag("Name", `minecraft:${blockId}`);
              });
            }
          }
        );

        const packedStates = packBlockStates(
          build.blocks,
          build.size,
          build.palette
        );
        writer.writeLongArrayTag("BlockStates", packedStates);

        writer.writeListTag("Entities", TAG_COMPOUND, 0, () => {});
        writer.writeListTag("PendingBlockTicks", TAG_COMPOUND, 0, () => {});
        writer.writeListTag("PendingFluidTicks", TAG_COMPOUND, 0, () => {});
        writer.writeListTag("TileEntities", TAG_COMPOUND, 0, () => {});
      });
    });
  });

  const nbtData = writer.toUint8Array();

  const blob = new Blob([nbtData.buffer as ArrayBuffer]);
  const cs = new CompressionStream("gzip");
  const stream = blob.stream().pipeThrough(cs);
  new Response(stream).blob().then((compressedBlob) => {
    const url = URL.createObjectURL(compressedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${build.name.replace(/\s+/g, "_")}.litematic`;
    a.click();
    URL.revokeObjectURL(url);
  });
}
