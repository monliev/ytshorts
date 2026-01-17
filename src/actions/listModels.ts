"use server";

export async function listModelsAction(apiKey: string) {
    if (!apiKey) return { success: false, error: "API Key is required" };

    try {
        // SDK doesn't always expose listModels reliably across versions
        // Manual fetch to the discovery endpoint
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey.trim()}`);
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || `HTTP ${response.status}`);
        }

        const modelList = await response.json();
        const availableModels = modelList.models || [];

        const results = [];
        for (const mData of availableModels) {
            const mName = mData.name.replace("models/", "");

            results.push({
                name: mName,
                available: true,
                description: mData.description
            });
        }

        return { success: true, models: results };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
