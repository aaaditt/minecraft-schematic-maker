"use client";

import { useReducer, useCallback, lazy, Suspense } from "react";
import { StoreContext, storeReducer, initialState } from "@/lib/store";
import TopBar from "@/components/TopBar";
import Toolbar from "@/components/Toolbar";
import RightPanel from "@/components/RightPanel";
import PromptBar from "@/components/PromptBar";
import LayerSlider from "@/components/LayerSlider";
import WelcomeScreen from "@/components/WelcomeScreen";
import { exportLitematic } from "@/lib/litematic";
import { exportBlueprint } from "@/lib/blueprint";

const VoxelRenderer = lazy(() => import("@/components/VoxelRenderer"));

export default function Home() {
  const [state, dispatch] = useReducer(storeReducer, initialState);

  const handleExport = useCallback(
    (format: "litematic" | "blueprint" | "materials") => {
      if (!state.build) return;

      switch (format) {
        case "litematic":
          exportLitematic(state.build);
          break;
        case "blueprint":
        case "materials":
          exportBlueprint(state.build, format);
          break;
      }
    },
    [state.build]
  );

  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      <div className="h-screen flex flex-col overflow-hidden">
        <TopBar onExport={handleExport} />

        <div className="flex-1 flex overflow-hidden">
          <Toolbar />

          <div className="flex-1 relative">
            <Suspense
              fallback={
                <div className="w-full h-full bg-[#0a0a1a] flex items-center justify-center text-gray-500">
                  Loading 3D renderer...
                </div>
              }
            >
              <VoxelRenderer />
            </Suspense>
            <LayerSlider />
            <WelcomeScreen />

            {state.error && (
              <div className="absolute bottom-16 left-4 right-4 bg-red-900/80 backdrop-blur text-red-200 px-4 py-2 rounded-lg text-sm z-30">
                {state.error}
                <button
                  onClick={() => dispatch({ type: "SET_ERROR", error: null })}
                  className="ml-2 text-red-400 hover:text-red-300"
                >
                  ✕
                </button>
              </div>
            )}

            {state.isGenerating && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-purple-900/80 backdrop-blur text-purple-200 px-4 py-2 rounded-lg text-sm z-30 flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                Generating blueprint...
              </div>
            )}
          </div>

          <RightPanel />
        </div>

        <PromptBar />
      </div>
    </StoreContext.Provider>
  );
}
