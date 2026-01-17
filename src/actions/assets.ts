"use server";

import { generateSpeech, generateImageFromPrompt } from "@/lib/media";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

export async function generateAssetsAction(
    narrative: string,
    imagePrompts: string[],
    segmentTexts: string[], // Added
    ctaPath?: string,      // Added
    geminiKey?: string,
    pollinationsKey?: string,
    imageStyle?: string,
    imageModel?: string
) {
    const runId = uuidv4();
    const outputDir = path.join(process.cwd(), "temp", runId);
    fs.mkdirSync(outputDir, { recursive: true });

    console.log(`[ACTION DIAGNOSTIC] generateAssetsAction started. RunID: ${runId}`);

    try {
        // 1. Generate Voice
        console.log("Generating voice...");
        const audioPath = await generateSpeech(narrative, outputDir);

        // 2. Generate Images (Sequential to avoid Rate Limit)
        console.log(`Generating ${imagePrompts.length} images sequentially...`);
        const imagePaths: string[] = [];

        for (let i = 0; i < imagePrompts.length; i++) {
            const isLast = i === imagePrompts.length - 1;
            const text = segmentTexts[i]?.toUpperCase() || "";
            const currentPrompt = imagePrompts[i];
            let matchedCtaPath: string | null = null;

            // CTA Detection Logic
            if ((isLast && ctaPath && fs.existsSync(ctaPath)) || currentPrompt === "SKIP_IMAGE") {
                if (ctaPath && fs.existsSync(ctaPath)) {
                    try {
                        const files = fs.readdirSync(ctaPath);
                        const ctaKeywords = ["LIKE", "SUBSCRIBE", "KOMEN", "SHARE", "IKUTI", "FOLLOW"];
                        for (const kw of ctaKeywords) {
                            if (text.includes(kw)) {
                                const match = files.find(f => {
                                    const base = path.parse(f).name.toUpperCase();
                                    return base === kw || kw === base || base.includes(kw) || kw.includes(base);
                                });
                                if (match) {
                                    matchedCtaPath = path.join(ctaPath, match);
                                    console.log(`[ACTION] CTA Match: ${matchedCtaPath}`);
                                    break;
                                }
                            }
                        }
                    } catch (e) {
                        console.error("[CTA] Read error:", e);
                    }
                }

                // Fallback Logic for skipped CTA
                if (!matchedCtaPath && currentPrompt === "SKIP_IMAGE") {
                    console.log(`[ACTION] Segmen ${i + 1} SKIP_IMAGE: Menggunakan gambar sebelumnya.`);
                    if (imagePaths.length > 0) {
                        imagePaths.push(imagePaths[imagePaths.length - 1]);
                    } else {
                        // Rare: 1st image is CTA? Generate anyway
                        const fallbackImg = await generateImageFromPrompt("Artistic background", outputDir, pollinationsKey, imageStyle, imageModel);
                        imagePaths.push(fallbackImg);
                    }
                    continue;
                }
            }

            if (matchedCtaPath) {
                imagePaths.push(matchedCtaPath);
                continue;
            }

            // AI Generation
            console.log(`[ACTION] Generating AI image ${i + 1} of ${imagePrompts.length}`);
            const imgPath = await generateImageFromPrompt(currentPrompt, outputDir, pollinationsKey, imageStyle, imageModel);
            imagePaths.push(imgPath);

            // Intelligent Jitter: Fast (1.5s) for Secret Keys, Safe (5s) for others
            const isSecretKey = pollinationsKey?.trim().startsWith("sk_");
            const isHeavy = imageModel && imageModel !== "turbo";

            let jitter = 1000; // Default fast
            if (isHeavy) {
                jitter = isSecretKey ? 1500 : 5000;
            } else if (!isSecretKey) {
                jitter = 2000;
            }

            if (i < imagePrompts.length - 1) {
                console.log(`[ACTION] Stability Pause: ${jitter}ms (${isSecretKey ? "Pro Speed" : "Standard Speed"})...`);
                await new Promise(r => setTimeout(r, jitter));
            }
        }

        return {
            success: true,
            assets: {
                audioPath,
                imagePaths,
                outputDir,
                runId
            }
        };
    } catch (error: any) {
        console.error("Asset generation failed:", error);
        return { success: false, error: error.message };
    }
}
