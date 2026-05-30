import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { findClosestBlock, getAllBlocks } from "@/lib/block-registry";
import type { VoxelBuild, VoxelBlock } from "@/lib/types";

const BLOCK_LIST = Object.keys(getAllBlocks()).join(", ");

function buildSystemPrompt(version: string): string {
  return `You are a Minecraft architecture expert. You convert reference images of real-world structures into detailed Minecraft voxel blueprints.

Your task: Analyze the provided image(s) and generate a 3D voxel representation using real Minecraft blocks from version ${version}.

Available blocks: ${BLOCK_LIST}

Output ONLY valid JSON with this exact structure:
{
  "name": "descriptive name of the build",
  "size": { "x": <width>, "y": <height>, "z": <depth> },
  "blocks": [
    { "x": 0, "y": 0, "z": 0, "blockId": "stone" },
    ...
  ]
}

Guidelines:
- Map real-world materials to their closest Minecraft block equivalents
- Use appropriate blocks: glass_pane for windows, oak_door for doors, stone_bricks for masonry, etc.
- Create a detailed structure — include walls, floors, roofs, windows, decorative elements
- Scale appropriately: 1 Minecraft block ≈ 1 meter in real life
- For large structures, focus on capturing the distinctive shape and silhouette
- Include interior structure where visible
- Use varied blocks for visual interest — don't make everything one material
- The Y axis is up (height), X and Z are horizontal
- Start from Y=0 as the ground level
- Generate at LEAST a few hundred blocks for any real structure
- Make the build look good from all angles

For modifications to existing builds: Apply the requested changes to the provided build data, keeping unchanged parts intact.`;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const prompt = formData.get("prompt") as string;
    const version = (formData.get("version") as string) || "1.21.11";
    const existingBuildStr = formData.get("existingBuild") as string | null;
    const imageFiles = formData.getAll("images") as File[];

    if (!prompt && imageFiles.length === 0) {
      return NextResponse.json(
        { error: "Provide a prompt or images" },
        { status: 400 }
      );
    }

    let apiKey = process.env.ANTHROPIC_API_KEY;

    // Turbopack workaround: env var may be registered but empty
    if (!apiKey) {
      const fs = await import("fs");
      const path = await import("path");
      try {
        const envPath = path.join(process.cwd(), ".env.local");
        const envContent = fs.readFileSync(envPath, "utf-8");
        const match = envContent.match(/ANTHROPIC_API_KEY=(.+)/);
        if (match) apiKey = match[1].trim();
      } catch { /* ignore */ }
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY not configured. Add it to .env.local" },
        { status: 500 }
      );
    }

    const client = new Anthropic({ apiKey });

    const content: Anthropic.MessageCreateParams["messages"][0]["content"] = [];

    for (const file of imageFiles) {
      const buffer = await file.arrayBuffer();
      const base64 = Buffer.from(buffer).toString("base64");
      const mediaType = file.type as
        | "image/jpeg"
        | "image/png"
        | "image/webp"
        | "image/gif";

      content.push({
        type: "image",
        source: { type: "base64", media_type: mediaType, data: base64 },
      });
    }

    let userPrompt = prompt || "Generate a Minecraft blueprint from these reference images.";

    if (existingBuildStr) {
      const existingBuild = JSON.parse(existingBuildStr);
      userPrompt += `\n\nExisting build data (modify this):\n${JSON.stringify({
        name: existingBuild.name,
        size: existingBuild.size,
        blockCount: existingBuild.blocks.length,
        palette: existingBuild.palette,
        sampleBlocks: existingBuild.blocks.slice(0, 50),
      })}`;
    }

    content.push({ type: "text", text: userPrompt });

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 16000,
      system: buildSystemPrompt(version),
      messages: [{ role: "user", content }],
    });

    const textContent = response.content.find((c: { type: string }) => c.type === "text");
    if (!textContent || textContent.type !== "text") {
      throw new Error("No text response from AI");
    }

    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in AI response");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    const blocks: VoxelBlock[] = parsed.blocks.map(
      (b: { x: number; y: number; z: number; blockId: string }) => ({
        x: b.x,
        y: b.y,
        z: b.z,
        blockId: getAllBlocks()[b.blockId] ? b.blockId : findClosestBlock(128, 128, 128),
      })
    );

    const palette = [...new Set(blocks.map((b) => b.blockId))];

    const build: VoxelBuild = {
      name: parsed.name || "Untitled Build",
      version,
      size: parsed.size || {
        x: Math.max(...blocks.map((b) => b.x)) + 1,
        y: Math.max(...blocks.map((b) => b.y)) + 1,
        z: Math.max(...blocks.map((b) => b.z)) + 1,
      },
      blocks,
      palette,
    };

    return NextResponse.json({ build });
  } catch (err) {
    console.error("Generation error:", err);

    let message = "Failed to generate blueprint";
    let status = 500;

    if (err instanceof Anthropic.APIError) {
      status = err.status;
      if (err.status === 400 && err.message.includes("credit balance")) {
        message = "Anthropic API credits exhausted. Please add credits at console.anthropic.com";
      } else if (err.status === 401) {
        message = "Invalid Anthropic API key. Check your .env.local file";
      } else if (err.status === 429) {
        message = "Rate limited. Please wait a moment and try again";
      } else {
        message = err.message;
      }
    } else if (err instanceof Error) {
      message = err.message;
    }

    return NextResponse.json({ error: message }, { status });
  }
}
