import axios from "axios";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function generateSpeech(text: string, outputDir: string): Promise<string> {
    const fileName = `voice_${uuidv4()}.mp3`;
    const filePath = path.join(outputDir, fileName);

    console.log(`Generating speech for: ${text.substring(0, 30)}...`);

    // Use edge-tts for high quality life-like voices
    // Voice choice: id-ID-ArdiNeural (Indonesian Male) or id-ID-GadisNeural (Indonesian Female)
    try {
        // Try calling edge-tts with absolute path from pip installation
        const edgeTtsPath = "/Users/nanditomonlievpassa/Library/Python/3.9/bin/edge-tts";
        const command = `${edgeTtsPath} --voice id-ID-ArdiNeural --text "${text.replace(/"/g, '\\"')}" --write-media ${filePath}`;

        await execAsync(command);

        if (!fs.existsSync(filePath)) {
            throw new Error("Voice file was not created by edge-tts");
        }

        return filePath;
    } catch (error: any) {
        console.error("TTS Generation failed:", error);
        throw new Error(`Gagal generate suara: ${error.message}`);
    }
}

import { GoogleGenerativeAI } from "@google/generative-ai";

const STYLE_KEYWORDS: Record<string, string> = {
    "Cinematic Digital": "cinematic digital art, professional lighting, ultra-detailed, 8k, vibrant atmosphere",
    "Cute 3D Cartoon": "cute 3d animation style, soft clay textures, bright playful colors, rounded shapes, high-quality 3d render",
    "Anime / Manga": "anime illustration style, clean black outlines, vibrant cel-shading, iconic japanese animation aesthetic",
    "Line Art Drawing": "clean black line art, hand-drawn ink sketch, white background, minimalist vector style",
    "Comic Book Art": "vintage comic book illustration, bold black ink outlines, halftone patterns, ben-day dots, high contrast",
    "Retro Pixel Art": "16-bit retro pixel art, video game aesthetic, limited vibrant palette, distinct blocky pixels",
    "Oil Painting": "oil painting on canvas, thick visible brushstrokes, rich impasto texture, historical art style",
    "Flat Vector": "flat vector illustration, minimalist graphic design, solid bold colors, clean geometric shapes, 2d"
};

export async function generateImageFromPrompt(prompt: string, outputDir: string, apiKey?: string, imageStyle?: string, imageModel: string = "turbo"): Promise<string> {
    const fileName = `img_${uuidv4()}.png`;
    const filePath = path.join(outputDir, fileName);

    // Style Forcing: Prefix the prompt with style keywords to override model bias
    let finalPrompt = prompt;
    if (imageStyle && STYLE_KEYWORDS[imageStyle]) {
        console.log(`[STYLE FORCE] Applying style: ${imageStyle}`);
        const keywords = STYLE_KEYWORDS[imageStyle];
        // Ensure prompt starts with style keywords for maximum impact
        finalPrompt = `${keywords}, ${prompt}`;
    }

    console.log(`[ACTION] Generating image with Final Prompt: ${finalPrompt.substring(0, 100)}...`);

    const trimmedKey = apiKey?.trim();
    const maskKey = trimmedKey ? `${trimmedKey.substring(0, 6)}...${trimmedKey.substring(trimmedKey.length - 4)}` : "None";
    console.log(`[DIAGNOSTIC] Pollinations Key: ${maskKey} (Length: ${trimmedKey?.length || 0})`);

    // Configuration (Enterprise compliant)
    const model = imageModel;
    const width = 1024;
    const height = 1024;
    const seed = Math.floor(Math.random() * 1000000);

    const isHeavy = model !== "turbo";
    const params = new URLSearchParams({
        model: model,
        width: width.toString(),
        height: height.toString(),
        seed: seed.toString(),
        enhance: isHeavy ? "false" : "true" // Disable enhance for heavy models to reduce processing wait
    });

    if (trimmedKey) {
        params.append("key", trimmedKey);
    }

    // NEW ENTERPRISE ENDPOINT (All models move to gen.pollinations.ai)
    const baseUrl = "https://gen.pollinations.ai/image";
    const url = `${baseUrl}/${encodeURIComponent(finalPrompt)}?${params.toString()}`;

    const maxRetries = 5; // Increased retries for heavy models
    let lastError = "";

    const timeout = isHeavy ? 120000 : 45000;
    console.log(`[ACTION] Configured Timeout: ${timeout}ms, Enhance: ${!isHeavy}`);

    const headers: Record<string, string> = {
        "User-Agent": "ShortsAgent/1.1.0"
    };
    if (trimmedKey) {
        headers["Authorization"] = `Bearer ${trimmedKey}`;
    }

    for (let i = 0; i < maxRetries; i++) {
        try {
            console.log(`[ACTION] Attempt ${i + 1}/${maxRetries} for image: ${finalPrompt.substring(0, 50)}...`);

            const response = await axios({
                url,
                method: 'GET',
                headers,
                responseType: 'arraybuffer',
                timeout
            });

            if (response.status === 200) {
                fs.writeFileSync(filePath, Buffer.from(response.data));
                console.log(`[DIAGNOSTIC] Pollinations image saved successfully!`);
                return filePath;
            }
        } catch (error: any) {
            lastError = error.message;
            const status = error.response?.status;

            if (status === 429) {
                console.warn(`[WARNING] Pollinations Rate Limited (429). Waiting 5s...`);
                await new Promise(resolve => setTimeout(resolve, 5000));
            } else {
                console.error(`[ERROR] Pollinations request failed (${status || 'Unknown'}):`, error.message);
                if (i < maxRetries - 1) {
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
            }
        }
    }

    // If we reached here, Pollinations failed.
    console.error(`[DIAGNOSTIC] Pollinations failed after ${maxRetries} attempts: ${lastError}`);

    // Last-resort fallback to DiceBear
    console.log("Using DiceBear ultra-fallback...");
    const fallbackUrl = `https://api.dicebear.com/7.x/identicon/png?seed=${encodeURIComponent(prompt)}`;
    const fbResponse = await axios.get(fallbackUrl, { responseType: 'arraybuffer' });
    fs.writeFileSync(filePath, Buffer.from(fbResponse.data));
    return filePath;
}
