"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";

export default function TopBar({
  onExport,
}: {
  onExport: (format: "litematic" | "blueprint" | "materials") => void;
}) {
  const { state } = useStore();
  const [showExport, setShowExport] = useState(false);

  return (
    <div className="h-10 bg-[#1a1a2e] border-b border-gray-800 flex items-center justify-between px-3">
      <div className="flex items-center gap-3">
        <span className="text-green-400 font-bold text-sm">⛏ MC Blueprint</span>
        <span className="text-gray-600">|</span>
        <span className="text-gray-500 text-xs">v1.21.11</span>
        {state.build && (
          <>
            <span className="text-gray-600">|</span>
            <span className="text-gray-400 text-xs">
              {state.build.name} — {state.build.blocks.length.toLocaleString()}{" "}
              blocks
            </span>
            <span className="text-gray-600">|</span>
            <span className="text-gray-500 text-xs">
              {state.build.size.x}×{state.build.size.y}×{state.build.size.z}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        {state.build && (
          <div className="relative">
            <button
              onClick={() => setShowExport(!showExport)}
              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
            >
              Export ▾
            </button>
            {showExport && (
              <div className="absolute right-0 top-8 bg-[#1e1e3a] border border-gray-700 rounded-lg shadow-xl z-50 w-48">
                <button
                  onClick={() => {
                    onExport("litematic");
                    setShowExport(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 rounded-t-lg"
                >
                  📐 Export .litematic
                </button>
                <button
                  onClick={() => {
                    onExport("blueprint");
                    setShowExport(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-gray-300 hover:bg-gray-700"
                >
                  🗺️ Layer Blueprint
                </button>
                <button
                  onClick={() => {
                    onExport("materials");
                    setShowExport(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 rounded-b-lg"
                >
                  📋 Materials List
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
