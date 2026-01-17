import { GoogleGenerativeAI } from "@google/generative-ai";

export interface VideoSegment {
  text: string;
  imagePrompt: string;
}

export interface VideoScript {
  segments: VideoSegment[];
  narrative: string; // Full text for TTS
  title: string;     // Added for filename naming
  duration: number;
}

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

export async function generateScript(theme: string, apiKey: string, imageStyle: string = "Cinematic Digital"): Promise<VideoScript> {
  const genAI = new GoogleGenerativeAI(apiKey.trim());
  const styleKeywords = STYLE_KEYWORDS[imageStyle] || STYLE_KEYWORDS["Cinematic Digital"];

  // Model-Retry Loop: Prioritize Lite and Flash models for Free Tier stability
  // Based on diagnostic: gemini-2.0-flash-lite and gemini-2.5-flash-lite exist.
  const modelNames = [
    "gemini-2.0-flash-lite", // Extremely high limits
    "gemini-2.5-flash-lite", // Modern stable Lite
    "gemini-2.0-flash",      // Standard fast model
    "gemini-2.5-flash",      // Next-gen stable Flash
    "gemini-flash-latest"    // Catch-all
  ];

  const prompt = `
    Anda adalah seorang pembuat konten YouTube Shorts profesional yang ahli dalam storytelling visual.
    Tema video: "${theme}"
    Gaya Visual yang DIWAJIBKAN: "${imageStyle}"
    Kata kunci gaya untuk Prompt Gambar: "${styleKeywords}"
    
    Tugas:
    1. Buat narasi video pendek yang menarik (Bahasa Indonesia).
    2. Panjang narasi HARUS maksimal 30 detik (55-65 kata).
    3. Bagi narasi menjadi tepat 6 segmen kronologis. (Wajib 6! Tidak boleh kurang atau lebih).
    4. Segmen PERTAMA wajib berupa judul/tema video sebagai hook visual.
    5. Segmen KEENAM (Last) wajib berupa Call to Action (CTA) seperti Like & Subscribe.
    6. Untuk SETIAP segmen, buatlah prompt gambar (Bahasa Inggris) yang sangat deskriptif.
    7. PENTING: Jangan sertakan teks atau karakter tulisan di dalam gambar (kecuali CTA yang sangat sederhana). Fokus pada simbol ikonik dan atmosfer visual.
    8. ATURAN GAYA: Anda WAJIB menyertakan kata kunci "${styleKeywords}" di awal setiap prompt gambar. 
    9. JANGAN gunakan kata-kata yang mengarah ke realisme/fotorealistik jika gaya yang dipilih adalah Anime, Comic, Pixel Art, atau Line Art. Pastikan output gambarnya sangat kental dengan gaya "${imageStyle}".
    10. STRATEGI VISUAL ANCHOR: Jangan hanya mendeskripsikan latar belakang. Hubungkan prompt gambar secara langsung dengan aksi atau simbol dari teks narasi di segmen tersebut (CONTOH: Jika narasi bicara tentang "Kebohongan", jangan hanya gambar orang sedih, tapi gambar hidung yang memanjang seperti Pinokio atau lidah bercabang (Visual Anchor)).
    
    Format Output JSON:
    {
      "title": "Misteri_Laut_Terlarang",
      "segments": [
        { "text": "Judul: Misteri Laut Dalam", "imagePrompt": "A mysterious glowing title card with ocean depths, no text, just bioluminescent vibes..." },
        { "text": "Poin 1: Tahukah kamu bahwa...", "imagePrompt": "Close-up of a surreal deep sea creature, glowing bioluminescence, cinematic lighting..." },
        { "text": "...", "imagePrompt": "..." },
        { "text": "Jangan lupa klik LIKE dan SUBSCRIBE!", "imagePrompt": "SKIP_IMAGE" }
      ],
      "narrative": "Teks narasi lengkap gabungan dari semua segmen. Segmen terakhir WAJIB memiliki CTA (Call to Action) yang sangat kuat, emosional, atau menantang. Gunakan gaya viral: 'Klik LIKE jika kamu sayang Ibu', 'KOMEN emot hati jika ingin masuk surga', atau 'SUBSCRIBE jika setuju'. Jika segmen terakhir mengandung CTA (LIKE/SUBSCRIBE/KOMEN/SHARE), set nilai imagePrompt menjadi 'SKIP_IMAGE' agar sistem menggunakan aset lokal.",
      "duration": 30
    }
  `;

  for (const mName of modelNames) {
    try {
      console.log(`[BRAINSTORM] Mencoba model: ${mName}...`);
      const model = genAI.getGenerativeModel({ model: mName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Clean potential markdown blocks
      const jsonContent = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(jsonContent);
      console.log(`[BRAINSTORM] Sukses menggunakan model: ${mName}`);
      return parsed;
    } catch (error: any) {
      console.warn(`[BRAINSTORM] Model ${mName} gagal:`, error.message);
      // If it's the last model, throw the error
      if (mName === modelNames[modelNames.length - 1]) {
        throw new Error(`Seluruh model Gemini gagal merespons. Terakhir (${mName}): ${error.message}`);
      }
      // Otherwise continue to next model with a slight jitter/delay
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
  }

  throw new Error("Gagal menginisialisasi model Gemini.");
}
