"use server";

import fs from "fs";
import path from "path";

export async function listDirectories(currentPath: string = "/") {
    try {
        const absolutePath = path.resolve(currentPath);
        const files = fs.readdirSync(absolutePath, { withFileTypes: true });

        const dirs = files
            .filter(f => f.isDirectory())
            .map(f => ({
                name: f.name,
                path: path.join(absolutePath, f.name)
            }));

        return {
            success: true,
            currentPath: absolutePath,
            parentPath: path.dirname(absolutePath),
            directories: dirs
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
