"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import type { Tool } from "@/lib/types";

const tools: { id: Tool; icon: string; label: string }[] = [
  { id: "select", icon: "🔍", label: "Select (pick block)" },
  { id: "paint", icon: "🎨", label: "Paint (L-click replace, R-click place)" },
  { id: "erase", icon: "🧹", label: "Erase (click to remove)" },
  { id: "fill", icon: "🪣", label: "Fill (replace all of type)" },
];

const cameraModes: { id: Tool; icon: string; label: string }[] = [
  { id: "orbit", icon: "🔄", label: "Orbit" },
  { id: "pan", icon: "✋", label: "Pan" },
];

export default function Toolbar() {
  const { state, dispatch } = useStore();
  const [showTransform, setShowTransform] = useState(false);

  return (
    <div className="w-11 bg-[#16162a] flex flex-col items-center pt-2 gap-1 border-r border-gray-800">
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => dispatch({ type: "SET_TOOL", tool: tool.id })}
          className={`w-8 h-8 rounded flex items-center justify-center text-sm transition-colors ${
            state.activeTool === tool.id
              ? "bg-blue-600"
              : "bg-gray-800 hover:bg-gray-700"
          }`}
          title={tool.label}
        >
          {tool.icon}
        </button>
      ))}

      <div className="w-5 h-px bg-gray-700 my-1" />

      {cameraModes.map((mode) => (
        <button
          key={mode.id}
          onClick={() => dispatch({ type: "SET_TOOL", tool: mode.id })}
          className={`w-8 h-8 rounded flex items-center justify-center text-sm transition-colors ${
            state.activeTool === mode.id
              ? "bg-blue-600"
              : "bg-gray-800 hover:bg-gray-700"
          }`}
          title={mode.label}
        >
          {mode.icon}
        </button>
      ))}

      <div className="w-5 h-px bg-gray-700 my-1" />

      <div className="relative">
        <button
          onClick={() => setShowTransform((v) => !v)}
          className={`w-8 h-8 rounded flex items-center justify-center text-sm transition-colors ${
            showTransform ? "bg-purple-600" : "bg-gray-800 hover:bg-gray-700"
          }`}
          title="Transform"
        >
          🔧
        </button>
        {showTransform && (
          <div className="absolute left-10 top-0 bg-[#1a1a3e] border border-gray-700 rounded shadow-lg p-2 z-50 w-36 space-y-1">
            <div className="text-[10px] text-gray-400 uppercase mb-1">
              Rotate
            </div>
            {(["x", "y", "z"] as const).map((axis) => (
              <button
                key={`rot-${axis}`}
                onClick={() => {
                  dispatch({ type: "ROTATE_BUILD", axis });
                  setShowTransform(false);
                }}
                className="w-full text-left text-xs text-gray-300 hover:bg-gray-700 px-2 py-1 rounded"
                disabled={!state.build}
              >
                Rotate {axis.toUpperCase()} 90°
              </button>
            ))}

            <div className="w-full h-px bg-gray-700 my-1" />
            <div className="text-[10px] text-gray-400 uppercase mb-1">
              Mirror
            </div>
            {(["x", "y", "z"] as const).map((axis) => (
              <button
                key={`mir-${axis}`}
                onClick={() => {
                  dispatch({ type: "MIRROR_BUILD", axis });
                  setShowTransform(false);
                }}
                className="w-full text-left text-xs text-gray-300 hover:bg-gray-700 px-2 py-1 rounded"
                disabled={!state.build}
              >
                Mirror {axis.toUpperCase()}
              </button>
            ))}

            <div className="w-full h-px bg-gray-700 my-1" />
            <div className="text-[10px] text-gray-400 uppercase mb-1">
              Scale
            </div>
            {[0.5, 2].map((factor) => (
              <button
                key={`scale-${factor}`}
                onClick={() => {
                  dispatch({ type: "SCALE_BUILD", factor });
                  setShowTransform(false);
                }}
                className="w-full text-left text-xs text-gray-300 hover:bg-gray-700 px-2 py-1 rounded"
                disabled={!state.build}
              >
                Scale {factor}x
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1" />

      <button
        onClick={() => dispatch({ type: "TOGGLE_LAYER_SLICE" })}
        className={`w-8 h-8 rounded flex items-center justify-center text-sm mb-2 transition-colors ${
          state.showLayerSlice
            ? "bg-purple-600"
            : "bg-gray-800 hover:bg-gray-700"
        }`}
        title="Layer Slice"
      >
        📊
      </button>
    </div>
  );
}
