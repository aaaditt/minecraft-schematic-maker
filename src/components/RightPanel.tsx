"use client";

import { useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import {
  getAllBlocks,
  formatBlockName,
  searchBlocks,
  getBlockHex,
  getMaterialsList,
} from "@/lib/block-registry";

type Tab = "blocks" | "materials" | "images";

function BlocksTab() {
  const { state, dispatch } = useStore();
  const [search, setSearch] = useState("");

  const filteredBlocks = useMemo(() => {
    if (!search) return Object.keys(getAllBlocks()).slice(0, 50);
    return searchBlocks(search).slice(0, 50);
  }, [search]);

  return (
    <div className="p-2">
      <input
        type="text"
        placeholder="🔎 Search blocks..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-[#0f172a] border border-gray-700 rounded px-2 py-1 text-xs text-gray-300 mb-2 focus:outline-none focus:border-blue-500"
      />
      <div className="text-[10px] text-gray-500 uppercase mb-1">
        Building Blocks
      </div>
      <div className="grid grid-cols-5 gap-1 mb-3">
        {filteredBlocks.map((blockId) => (
          <button
            key={blockId}
            onClick={() =>
              dispatch({ type: "SET_SELECTED_BLOCK", blockId })
            }
            className={`aspect-square rounded-sm border-2 transition-colors ${
              state.selectedBlock === blockId
                ? "border-blue-400"
                : "border-transparent hover:border-gray-600"
            }`}
            style={{ backgroundColor: getBlockHex(blockId) }}
            title={formatBlockName(blockId)}
          />
        ))}
      </div>
      {state.selectedBlock && (
        <div className="text-xs text-gray-400 mt-1">
          Selected: {formatBlockName(state.selectedBlock)}
        </div>
      )}
    </div>
  );
}

function MaterialsTab() {
  const { state } = useStore();

  const materials = useMemo(() => {
    if (!state.build) return [];
    return getMaterialsList(state.build.blocks);
  }, [state.build]);

  const totalBlocks = materials.reduce((sum, m) => sum + m.count, 0);

  if (!state.build) {
    return (
      <div className="p-2 text-xs text-gray-500 text-center mt-8">
        Generate a build to see materials
      </div>
    );
  }

  return (
    <div className="p-2">
      <div className="text-[10px] text-gray-500 uppercase mb-1">
        Materials ({totalBlocks.toLocaleString()} total)
      </div>
      <div className="space-y-0.5 max-h-[calc(100vh-240px)] overflow-y-auto">
        {materials.map(({ blockId, count }) => (
          <div
            key={blockId}
            className="flex items-center justify-between text-xs text-gray-300 py-0.5"
          >
            <div className="flex items-center gap-1.5">
              <div
                className="w-3 h-3 rounded-sm flex-shrink-0"
                style={{ backgroundColor: getBlockHex(blockId) }}
              />
              <span className="truncate">{formatBlockName(blockId)}</span>
            </div>
            <span className="text-gray-500 ml-2 flex-shrink-0">
              {count.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ImagesTab() {
  const { state } = useStore();

  if (state.uploadedImages.length === 0) {
    return (
      <div className="p-2 text-xs text-gray-500 text-center mt-8">
        No reference images uploaded yet
      </div>
    );
  }

  return (
    <div className="p-2 space-y-2">
      <div className="text-[10px] text-gray-500 uppercase mb-1">
        Reference Images ({state.uploadedImages.length})
      </div>
      {state.uploadedImages.map((file, i) => (
        <div key={i} className="rounded overflow-hidden border border-gray-700">
          <img
            src={URL.createObjectURL(file)}
            alt={file.name}
            className="w-full h-24 object-cover"
          />
          <div className="px-1.5 py-1 text-[10px] text-gray-400 truncate bg-[#0f172a]">
            {file.name}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RightPanel() {
  const [activeTab, setActiveTab] = useState<Tab>("blocks");

  const tabs: { id: Tab; label: string }[] = [
    { id: "blocks", label: "Blocks" },
    { id: "materials", label: "Materials" },
    { id: "images", label: "Images" },
  ];

  return (
    <div className="w-52 bg-[#16162a] border-l border-gray-800 flex flex-col">
      <div className="flex border-b border-gray-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-1.5 text-[11px] text-center transition-colors ${
              activeTab === tab.id
                ? "text-blue-400 border-b-2 border-blue-500 bg-[#1a1a3e]"
                : "text-gray-500 hover:text-gray-400"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {activeTab === "blocks" && <BlocksTab />}
        {activeTab === "materials" && <MaterialsTab />}
        {activeTab === "images" && <ImagesTab />}
      </div>
    </div>
  );
}
