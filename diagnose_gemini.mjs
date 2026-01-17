import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";

async function diagnose() {
    const apiKey = process.argv[2];
    if (!apiKey) {
        console.error("Please provide API Key as argument");
        process.exit(1);
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Attempt to list models manually via fetch if SDK doesn't support it directly in a way we know
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();
        fs.writeFileSync("gemini_diagnostic.json", JSON.stringify(data, null, 2));
        console.log("Diagnostic data saved to gemini_diagnostic.json");
    } catch (e) {
        console.error("Failed to fetch models:", e);
    }
}

diagnose();
