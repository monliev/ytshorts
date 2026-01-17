"use server";

import { renderVideo, getRandomFileFromFolder, getAudioDuration } from "@/lib/ffmpeg";
import path from "path";
import fs from "fs";

export async function renderShortsAction(params: {
    robloxPath: string,
    characterPath: string,
    audioPath: string,
    imagePaths: string[],
    ctaPath?: string,
    fontName?: string,
    duration: number,
    runId: string,
    title?: string, // Added
    outputFolderPath: string,
    captionPosition: string,
    characterPosition: string,
    narrative: string,
    segmentTexts: string[]
}) {
    const robloxPath = params.robloxPath.trim();
    const characterPath = params.characterPath.trim();
    const outputFolderPath = params.outputFolderPath.trim();

    try {
        // 0. Ensure output directory exists and is writable
        try {
            if (!fs.existsSync(outputFolderPath)) {
                fs.mkdirSync(outputFolderPath, { recursive: true });
            }
            fs.accessSync(outputFolderPath, fs.constants.W_OK);
        } catch (e: any) {
            throw new Error(`Folder output tidak bisa diakses atau tidak bisa ditulisi: ${outputFolderPath}. Detil: ${e.message}`);
        }

        // 1. Select Random Backgrounds
        console.log(`Checking folders: Roblox=${robloxPath}, Char=${characterPath}`);
        const bgVideo = await getRandomFileFromFolder(robloxPath);
        const charVideo = await getRandomFileFromFolder(characterPath);

        if (!bgVideo || !charVideo) {
            throw new Error(`Tidak bisa menemukan video sumber di folder yang ditentukan. [Roblox: ${robloxPath}, Char: ${characterPath}]`);
        }

        console.log(`Found videos: BG=${bgVideo}, Char=${charVideo}`);
        console.log(`Using audio: ${params.audioPath}`);

        // 2. Detect Actual Audio Duration for Perfect Sync
        const actualDuration = await getAudioDuration(params.audioPath);
        console.log(`[ACTION] Detected Actual Audio Duration: ${actualDuration}s`);

        // 3. Render Final Video
        const safeTitle = (params.title || "shorts")
            .trim()
            .replace(/\s+/g, "_")
            .replace(/[^a-zA-Z0-9_\-]/g, "");

        const finalOutputPath = path.join(outputFolderPath, `${safeTitle}_${params.runId.split("-")[0]}.mp4`);
        console.log(`Rendering final video to: ${finalOutputPath}`);

        const imagePaths = [...params.imagePaths];

        // Safety Check: Avoid empty strings or project directories
        if (!bgVideo || !fs.existsSync(bgVideo) || fs.lstatSync(bgVideo).isDirectory()) {
            throw new Error(`Folder Roblox tidak valid atau kosong: ${bgVideo}`);
        }
        if (!charVideo || !fs.existsSync(charVideo) || fs.lstatSync(charVideo).isDirectory()) {
            throw new Error(`Folder Karakter tidak valid atau kosong: ${charVideo}`);
        }

        // Dynamic CTA Replacement
        if (params.ctaPath && fs.existsSync(params.ctaPath)) {
            const lastSegmentStr = params.segmentTexts[params.segmentTexts.length - 1]?.toUpperCase() || "";
            const keywords = ["LIKE", "SUBSCRIBE", "KOMEN", "SHARE", "IKUTI", "FOLLOW"];
            console.log(`[CTA DIAGNOSTIC] Path: ${params.ctaPath}`);
            console.log(`[CTA DIAGNOSTIC] Segment Akhir: "${lastSegmentStr}"`);

            try {
                const files = fs.readdirSync(params.ctaPath);
                let found = false;
                for (const kw of keywords) {
                    if (lastSegmentStr.includes(kw)) {
                        // Find file that matches the keyword (case-insensitive)
                        const bestMatch = files.find(f => {
                            const base = path.parse(f).name.toUpperCase();
                            return base === kw || base.includes(kw) || kw.includes(base);
                        });

                        if (bestMatch) {
                            const ctaFile = path.join(params.ctaPath, bestMatch);
                            console.log(`[ACTION] CTA Match Found! File: ${ctaFile}`);
                            imagePaths[imagePaths.length - 1] = ctaFile;
                            found = true;
                            break;
                        }
                    }
                }
                if (!found) console.warn("[CTA DIAGNOSTIC] Tidak ada file yang cocok dengan kata kunci di folder CTA.");
            } catch (e) {
                console.error("[CTA DIAGNOSTIC] Gagal membaca folder CTA:", e);
            }
        }

        // Failsafe: Ensure no empty strings reach FFmpeg
        for (let i = 0; i < imagePaths.length; i++) {
            if (!imagePaths[i] || imagePaths[i] === "") {
                console.warn(`[ACTION] Found empty image path at index ${i}. Using fallback.`);
                imagePaths[i] = i > 0 ? imagePaths[i - 1] : imagePaths[i + 1];
            }
        }

        await renderVideo({
            backgroundPath: bgVideo,
            characterPath: charVideo,
            generatedImages: imagePaths,
            audioPath: params.audioPath,
            outputPath: finalOutputPath,
            duration: actualDuration,
            captionPosition: params.captionPosition,
            characterPosition: params.characterPosition,
            narrative: params.narrative,
            fontName: params.fontName,
            segmentTexts: params.segmentTexts
        });

        return { success: true, videoPath: finalOutputPath };
    } catch (error: any) {
        console.error("Rendering failed:", error);
        return { success: false, error: error.message };
    }
}
