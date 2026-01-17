"use server";

import { generateScript } from "@/lib/gemini";

export async function brainstormAction(formData: FormData) {
    const theme = formData.get("theme") as string;
    const imageStyle = formData.get("imageStyle") as string || "Cinematic Digital";
    const geminiKey = formData.get("geminiKey") as string;

    if (!theme || !geminiKey) {
        return { success: false, error: "Tema dan API Key wajib diisi" };
    }

    try {
        const script = await generateScript(theme, geminiKey, imageStyle);
        return { success: true, script };
    } catch (error: any) {
        console.error("Brainstorm failed:", error);
        return { success: false, error: error.message };
    }
}
