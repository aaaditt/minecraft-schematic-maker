"use client";

import { useState, useRef } from "react";
import { useStore } from "@/lib/store";

export default function PromptBar() {
  const { state, dispatch } = useStore();
  const [prompt, setPrompt] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit() {
    if (!prompt.trim() && state.uploadedImages.length === 0) return;

    dispatch({ type: "SET_GENERATING", value: true });
    dispatch({ type: "SET_ERROR", error: null });

    try {
      const formData = new FormData();
      formData.append("prompt", prompt);
      formData.append("version", "1.21.11");

      if (state.build) {
        formData.append("existingBuild", JSON.stringify(state.build));
      }

      for (const file of state.uploadedImages) {
        formData.append("images", file);
      }

      const res = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Generation failed");
      }

      const data = await res.json();
      dispatch({ type: "SET_BUILD", build: data.build });
      setPrompt("");
    } catch (err) {
      dispatch({
        type: "SET_ERROR",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      dispatch({ type: "SET_GENERATING", value: false });
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      dispatch({ type: "ADD_IMAGES", files: Array.from(e.target.files) });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="bg-[#1a1a2e] border-t border-gray-800 px-3 py-2 flex gap-2 items-center">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      <button
        onClick={() => fileInputRef.current?.click()}
        className="text-lg hover:bg-gray-700 rounded p-1 transition-colors"
        title="Attach images"
      >
        📎
      </button>

      {state.uploadedImages.length > 0 && (
        <div className="flex gap-1 items-center">
          {state.uploadedImages.map((file, i) => (
            <div
              key={i}
              className="w-8 h-8 rounded overflow-hidden border border-gray-600"
            >
              <img
                src={URL.createObjectURL(file)}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ))}
          <button
            onClick={() => dispatch({ type: "CLEAR_IMAGES" })}
            className="text-xs text-gray-500 hover:text-gray-300 ml-1"
          >
            ✕
          </button>
        </div>
      )}

      <input
        type="text"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={
          state.build
            ? "Describe modifications... or drop more reference images"
            : "Describe what to build, or attach reference images..."
        }
        disabled={state.isGenerating}
        className="flex-1 bg-[#0f172a] border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-300 placeholder-gray-600 focus:outline-none focus:border-blue-500 disabled:opacity-50"
      />

      <button
        onClick={handleSubmit}
        disabled={
          state.isGenerating ||
          (!prompt.trim() && state.uploadedImages.length === 0)
        }
        className="bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
      >
        {state.isGenerating ? "Generating..." : "Send"}
      </button>
    </div>
  );
}
