"use client";

import { useStore } from "@/lib/store";

export default function LayerSlider() {
  const { state, dispatch } = useStore();

  if (!state.build || !state.showLayerSlice) return null;

  const maxY = state.build.size.y - 1;
  const blocksAtLevel = state.build.blocks.filter(
    (b) => b.y === state.yLevel
  ).length;

  return (
    <div className="absolute right-3 top-3 bottom-3 w-8 bg-[#1a1a2e]/90 backdrop-blur rounded-lg flex flex-col items-center justify-between py-2 z-10">
      <span className="text-[9px] text-gray-500">{maxY}</span>
      <input
        type="range"
        min={0}
        max={maxY}
        value={state.yLevel}
        onChange={(e) =>
          dispatch({ type: "SET_Y_LEVEL", y: parseInt(e.target.value) })
        }
        className="slider-vertical h-full"
        style={{
          writingMode: "vertical-lr",
          direction: "rtl",
          width: "20px",
        }}
      />
      <span className="text-[9px] text-gray-500">0</span>
      <div className="mt-1 text-center">
        <div className="text-[10px] text-blue-400 font-bold">Y:{state.yLevel}</div>
        <div className="text-[8px] text-gray-500">{blocksAtLevel}b</div>
      </div>
    </div>
  );
}
