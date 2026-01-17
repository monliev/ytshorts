import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";

// Configure FFmpeg paths
// Configure FFmpeg paths - PORTABLE MODE
const isWin = process.platform === "win32";
const localBin = path.join(process.cwd(), "bin");
const localFfmpeg = path.join(localBin, isWin ? "ffmpeg.exe" : "ffmpeg");
const localFfprobe = path.join(localBin, isWin ? "ffprobe.exe" : "ffprobe");

// Priority: 1. ENV, 2. Local bin/ folder, 3. Homebrew/System default
const FFMPEG_PATH = process.env.FFMPEG_PATH || (fs.existsSync(localFfmpeg) ? localFfmpeg : (isWin ? "ffmpeg" : "/opt/homebrew/bin/ffmpeg"));
const FFPROBE_PATH = process.env.FFPROBE_PATH || (fs.existsSync(localFfprobe) ? localFfprobe : (isWin ? "ffprobe" : "/opt/homebrew/bin/ffprobe"));

ffmpeg.setFfmpegPath(FFMPEG_PATH);
ffmpeg.setFfprobePath(FFPROBE_PATH);

const ffprobePromise = (path: string): Promise<ffmpeg.FfprobeData> => {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(path, (err, data) => {
            if (err) resolve({} as any);
            else resolve(data);
        });
    });
};

export async function getAudioDuration(audioPath: string): Promise<number> {
    try {
        const data = await ffprobePromise(audioPath);
        return data.format.duration || 30;
    } catch (e) { return 30; }
}

export const FONT_MAP: Record<string, { path: string, style?: string }> = {
    "Futura": { path: "/System/Library/Fonts/Supplemental/Futura.ttc", style: "Condensed ExtraBold" },
    "Arial Black": { path: "/System/Library/Fonts/Supplemental/Arial Black.ttf" },
    "Impact": { path: "/System/Library/Fonts/Supplemental/Impact.ttf" }
};

export interface RenderOptions {
    backgroundPath: string;
    characterPath: string;
    generatedImages: string[];
    audioPath: string;
    outputPath: string;
    duration: number;
    captionPosition: string;
    characterPosition: string;
    narrative: string;
    fontName?: string;
    segmentTexts: string[];
}

export async function renderVideo(options: RenderOptions): Promise<string> {
    return new Promise((resolve, reject) => {
        const command = ffmpeg();
        const imgCount = options.generatedImages.length;
        const segmentDuration = options.duration / (imgCount || 1);

        const bgPath = path.resolve(options.backgroundPath);
        const charPath = path.resolve(options.characterPath);
        const audioPath = path.resolve(options.audioPath);
        const outPath = path.resolve(options.outputPath);
        const imgPaths = options.generatedImages.map(img => path.resolve(img));

        console.log("[VERSION] FFMPEG ENGINE v4.1 - RECOVERY MODE ACTIVE");

        // 1. Inputs
        command.input(bgPath);
        imgPaths.forEach(img => command.input(img).inputOptions(['-loop 1']));
        command.input(charPath).inputOptions(['-stream_loop -1']);
        command.input(audioPath);

        // 2. Complex Filter
        let filter = [];

        // Background
        filter.push(`[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[bg_scaled]`);

        // Image layering - RECOVERY MODE (Simple Overlays)
        let lastV = "bg_scaled";
        imgPaths.forEach((_, i) => {
            const outLabel = `v_layer${i}`;
            const startTime = i * segmentDuration;
            const endTime = (i + 1) * segmentDuration;

            // Step 1: Basic Scale (Static, No t/n variables)
            filter.push(`[${i + 1}:v]scale=800:800:force_original_aspect_ratio=decrease,format=rgba[img_fixed_${i}]`);

            // Step 2: Overlay centered
            filter.push(`[${lastV}][img_fixed_${i}]overlay=x=(W-w)/2:y=140:enable='between(t,${startTime},${endTime})'[${outLabel}]`);
            lastV = outLabel;
        });

        // Character
        const charIdx = imgCount + 1;
        filter.push(`[${charIdx}:v]colorkey=0x000000:0.1:0.1,scale=500:-1[char_ready]`);
        let charPos = "main_w-overlay_w-50:main_h-overlay_h-50";
        if (options.characterPosition === "Bottom Center") charPos = "(main_w-overlay_w)/2:main_h-overlay_h-50";
        else if (options.characterPosition === "Bottom Left") charPos = "50:main_h-overlay_h-50";
        filter.push(`[${lastV}][char_ready]overlay=${charPos}[v_with_char]`);

        // Subtitles
        const allWords = options.narrative.trim().split(/\s+/).filter(w => w.length > 0);
        const timePerWord = options.duration / (allWords.length || 1);
        const selectedFont = options.fontName && FONT_MAP[options.fontName] ? options.fontName : "Futura";
        const fontConfig = FONT_MAP[selectedFont];

        let finalV = "v_with_char";
        const clusters: string[][] = [];
        let temp: string[] = [];
        for (const word of allWords) {
            if (temp.length >= 2 || (temp.join(" ").length + word.length > 15)) {
                clusters.push(temp);
                temp = [word];
            } else {
                temp.push(word);
            }
        }
        if (temp.length > 0) clusters.push(temp);

        let currentElapsed = 0;
        clusters.forEach((cluster, i) => {
            const nextLabel = `v_txt_${i}`;
            const escaped = cluster.join(" ").toUpperCase()
                .replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/:/g, "\\:").replace(/,/g, "\\,").replace(/%/g, "\\%").replace(/&/g, "\\&");
            const startT = currentElapsed * timePerWord;
            const endT = startT + (cluster.length * timePerWord);
            currentElapsed += cluster.length;

            const safeFont = fontConfig.path.replace(/\s/g, "\\ ");

            filter.push(`[${finalV}]drawtext=fontfile='${safeFont}':text='${escaped}':fontcolor=yellow:bordercolor=black:borderw=7:fontsize=85:x=(w-text_w)/2:y=1120:enable='between(t,${startT},${endT})'[${nextLabel}]`);
            finalV = nextLabel;
        });

        const audioIdx = imgCount + 2;
        command
            .complexFilter(filter.join(';'))
            .outputOptions([
                `-map [${finalV}]`,
                `-map ${audioIdx}:a`,
                "-c:v libx264",
                "-pix_fmt yuv420p",
                "-preset fast",
                "-shortest",
                "-y"
            ])
            .duration(options.duration)
            .output(outPath)
            .on("error", (err, stdout, stderr) => {
                reject(new Error(`FFmpeg Failed: ${err.message}\n${stderr?.substring(stderr.length - 1000)}`));
            })
            .on("end", () => resolve(outPath))
            .run();
    });
}

export async function getRandomFileFromFolder(folderPath: string): Promise<string | null> {
    try {
        const files = fs.readdirSync(folderPath).filter(f => [".mp4", ".mov", ".avi", ".mkv"].includes(path.extname(f).toLowerCase()));
        if (files.length === 0) return null;
        return path.join(folderPath, files[Math.floor(Math.random() * files.length)]);
    } catch (e) { return null; }
}
