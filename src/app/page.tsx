"use client";

import { useState, useEffect } from "react";
import { renderShortsAction } from "@/actions/generate";
import { generateAssetsAction } from "@/actions/assets";
import { brainstormAction } from "@/actions/brainstorm";
import { listModelsAction } from "@/actions/listModels";
import FolderPicker from "@/components/FolderPicker";

type Step = "setup" | "brainstorm" | "preview" | "assets" | "render";

export default function Home() {
  const [step, setStep] = useState<Step>("setup");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [pollinationsKey, setPollinationsKey] = useState("");
  const [theme, setTheme] = useState("");
  const [robloxPath, setRobloxPath] = useState("");
  const [characterPath, setCharacterPath] = useState("");
  const [scriptPreview, setScriptPreview] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [modelResults, setModelResults] = useState<any[]>([]);
  const [outputFolderPath, setOutputFolderPath] = useState("");
  const [logs, setLogs] = useState<{ msg: string, type: 'info' | 'error' | 'success', time: string }[]>([]);
  const [captionPosition, setCaptionPosition] = useState("Center");
  const [characterPosition, setCharacterPosition] = useState("Bottom Center");
  const [ctaPath, setCtaPath] = useState("");
  const [selectedFont, setSelectedFont] = useState("Futura");
  const [imageStyle, setImageStyle] = useState("Cinematic Digital");
  const [imageModel, setImageModel] = useState("turbo");
  const [generatedAssets, setGeneratedAssets] = useState<{ audioPath: string, imagePaths: string[], runId: string } | null>(null);

  // Progress states
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [subStatus, setSubStatus] = useState("");

  const [showPicker, setShowPicker] = useState<"roblox" | "character" | "output" | "cta" | null>(null);

  const addLog = (msg: string, type: 'info' | 'error' | 'success' = 'info') => {
    setLogs(prev => [{ msg, type, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 50));
  };

  // Persistence for API Key and Paths
  useEffect(() => {
    const savedKey = localStorage.getItem("gemini_key") || "";
    const savedPol = localStorage.getItem("pollinations_key") || "";
    const savedRoblox = localStorage.getItem("roblox_path") || "";
    const savedChar = localStorage.getItem("char_path") || "";
    const savedOutput = localStorage.getItem("output_path") || "";

    setGeminiKey(savedKey);
    setPollinationsKey(savedPol);
    setRobloxPath(savedRoblox);
    setCharacterPath(savedChar);
    setCtaPath(localStorage.getItem("cta_path") || "");
    setOutputFolderPath(savedOutput);

    setCaptionPosition(localStorage.getItem("caption_pos") || "Center");
    setCharacterPosition(localStorage.getItem("char_pos") || "Bottom Center");
    setSelectedFont(localStorage.getItem("selected_font") || "Futura");
    setImageStyle(localStorage.getItem("image_style") || "Cinematic Digital");
    setImageModel(localStorage.getItem("image_model") || "turbo");

    if (savedKey) {
      setStep("brainstorm");
      addLog("Konfigurasi dimuat dari penyimpanan lokal.");
    }
  }, []);

  const saveSettings = () => {
    localStorage.setItem("gemini_key", geminiKey.trim());
    localStorage.setItem("pollinations_key", pollinationsKey.trim());
    localStorage.setItem("roblox_path", robloxPath.trim());
    localStorage.setItem("char_path", characterPath.trim());
    localStorage.setItem("cta_path", ctaPath.trim());
    localStorage.setItem("output_path", outputFolderPath.trim());
    localStorage.setItem("caption_pos", captionPosition);
    localStorage.setItem("char_pos", characterPosition);
    localStorage.setItem("selected_font", selectedFont);
    localStorage.setItem("image_style", imageStyle);
    localStorage.setItem("image_model", imageModel);
    addLog("Pengaturan berhasil disimpan.");
  };

  const probeModels = async () => {
    if (!geminiKey) {
      alert("Masukkan API Key dulu untuk mengetes.");
      return;
    }
    setLoading(true);
    addLog("Memulai pengecekan model Gemini...");
    setStatus("Sedang mengecek model yang tersedia...");
    const res = await listModelsAction(geminiKey);
    if (res.success) {
      setModelResults(res.models || []);
      setStatus("Pengecekan selesai.");
      addLog("Pengecekan model selesai.", "success");
    } else {
      addLog("Gagal cek model: " + res.error, "error");
      alert("Gagal cek model: " + res.error);
    }
    setLoading(false);
  };

  const handleBrainstorm = async (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings();

    const tRoblox = robloxPath.trim();
    const tChar = characterPath.trim();
    const tOutput = outputFolderPath.trim();

    if (!theme || !tRoblox || !tChar || !tOutput) {
      alert("Mohon lengkapi tema dan semua path folder (termasuk folder output).");
      return;
    }
    setLoading(true);
    addLog(`Memulai brainstorming tema: "${theme}"`);
    setStatus("Gemini sedang memikirkan narasi terbaik...");

    const formData = new FormData();
    formData.append("theme", theme);
    formData.append("imageStyle", imageStyle);
    formData.append("geminiKey", geminiKey);

    try {
      setIsProcessing(true);
      setProgress(10);
      setSubStatus("🤔 Gemini sedang memikirkan ide video...");

      const interval = setInterval(() => {
        setProgress(prev => {
          const next = prev < 90 ? prev + 5 : prev;
          if (next === 40) setSubStatus("✍️ Sedang menyusun narasi Bahasa Indonesia...");
          if (next === 70) setSubStatus("🎨 Menyiapkan prompt visual untuk gambar...");
          return next;
        });
      }, 800);

      const resp = await brainstormAction(formData);
      clearInterval(interval);

      if (resp.success) {
        setProgress(100);
        setScriptPreview(resp.script);
        setTimeout(() => {
          setStep("preview");
          setIsProcessing(false);
          setProgress(0);
        }, 500);
        addLog("Narasi berhasil dibuat oleh Gemini.", "success");
      } else {
        setIsProcessing(false);
        addLog("Gagal brainstorm: " + resp.error, "error");
        alert("Gagal Brainstorm: " + resp.error);
      }
    } catch (err: any) {
      setIsProcessing(false);
      addLog("Error sistem: " + err.message, "error");
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAssets = async () => {
    if (!scriptPreview) return;
    setLoading(true);
    setIsProcessing(true);
    setProgress(5);
    setSubStatus("🎙️ Sedang mensintesis suara narasi...");

    addLog("Menyiapkan aset suara dan gambar...");

    try {
      // Fake progress for voice (0-30%)
      const vInterval = setInterval(() => {
        setProgress(prev => {
          if (prev < 25) return prev + 2;
          if (prev === 24) setSubStatus("✅ Suara selesai! Memulai pembuatan gambar...");
          return prev;
        });
      }, 400);

      const assetResp = await generateAssetsAction(
        scriptPreview.narrative,
        scriptPreview.segments.map((s: any) => s.imagePrompt),
        scriptPreview.segments.map((s: any) => s.text),
        ctaPath,
        geminiKey,
        pollinationsKey,
        imageStyle,
        imageModel
      );

      clearInterval(vInterval);

      if (assetResp.success && assetResp.assets) {
        setSubStatus("🖼️ Semua gambar selesai! Sedang menyiapkan preview...");
        setProgress(100);
        setGeneratedAssets(assetResp.assets);
        setTimeout(() => {
          setStep("assets");
          setIsProcessing(false);
          setProgress(0);
        }, 1200);
        addLog("Aset berhasil dibuat. Silakan tinjau sebelum render.", "success");
      } else {
        setIsProcessing(false);
        addLog("Gagal generate aset: " + assetResp.error, "error");
        alert("Gagal: " + assetResp.error);
      }
    } catch (err: any) {
      setIsProcessing(false);
      addLog("Error: " + err.message, "error");
    } finally {
      setLoading(false);
      setStatus("");
    }
  };

  const handleFinalRender = async () => {
    if (!generatedAssets || !scriptPreview) return;
    setLoading(true);
    setIsProcessing(true);
    setProgress(5);
    setSubStatus("🎬 Inisialisasi engine FFmpeg...");
    addLog("Memulai FFmpeg untuk penggabungan video...");

    try {
      const rInterval = setInterval(() => {
        setProgress(prev => {
          const next = prev < 95 ? prev + 1 : prev;
          if (next === 20) setSubStatus("🖼️ Melakukan rendering layer gambar & Ken Burns...");
          if (next === 50) setSubStatus("🎙️ Menggabungkan audio narasi & karakter robot...");
          if (next === 80) setSubStatus("✍️ Membakar subtitle tebal ke dalam video...");
          return next;
        });
      }, 1200);

      const renderResp = await renderShortsAction({
        robloxPath: robloxPath.trim(),
        characterPath: characterPath.trim(),
        audioPath: generatedAssets.audioPath,
        imagePaths: generatedAssets.imagePaths,
        ctaPath: ctaPath.trim(),
        fontName: selectedFont,
        duration: scriptPreview.duration,
        runId: generatedAssets.runId,
        title: scriptPreview.title, // Passed Title
        outputFolderPath: outputFolderPath.trim(),
        captionPosition,
        characterPosition,
        narrative: scriptPreview.narrative,
        segmentTexts: scriptPreview.segments.map((s: any) => s.text)
      });

      clearInterval(rInterval);

      if (renderResp.success) {
        setSubStatus("🎉 Video berhasil dirender!");
        setProgress(100);
        addLog("Video Shorts berhasil dibuat!", "success");
        setResult(renderResp);
        setTimeout(() => {
          setStep("render");
          setIsProcessing(false);
          setProgress(0);
        }, 1200);
        setStatus("🎉 Selesai!");
      } else {
        setIsProcessing(false);
        addLog("Gagal render FFmpeg: " + renderResp.error, "error");
        alert("Gagal Render: " + renderResp.error);
      }
    } catch (err: any) {
      setIsProcessing(false);
      addLog("Kesalahan proses: " + err.message, "error");
      alert("Terjadi Kesalahan: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main>
      <div className="glass-card">
        <h1>Shorts Agent AI</h1>

        {step === "setup" && (
          <div className="step-content">
            <p className="subtitle">Langkah Awal: Konfigurasi Kunci & Folder</p>
            <div className="form-group">
              <label>Gemini API Key (Google AI Studio)</label>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AI Studio Key untuk Script & Voice"
              />
            </div>
            <div className="form-group">
              <label>Pollinations API Key (Pro)</label>
              <input
                type="password"
                value={pollinationsKey}
                onChange={(e) => setPollinationsKey(e.target.value)}
                placeholder="Key untuk Image Generation (Flux)"
              />
              <p style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>
                Gunakan key Pollinations Pro Anda (opsional, tapi disarankan).
              </p>
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>AI Image Model (Pollinations)</label>
              <select
                value={imageModel}
                onChange={(e) => setImageModel(e.target.value)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', appearance: 'none', cursor: 'pointer' }}
              >
                <option value="turbo">Turbo (SDXL Turbo - Fastest)</option>
                <option value="flux">Flux (High Detail)</option>
                <option value="veo">Veo (Realism)</option>
                <option value="nanobanana">NanoBanana</option>
                <option value="nanobanana-pro">NanoBanana Pro</option>
                <option value="seedream">SeeDream</option>
                <option value="seedream-pro">SeeDream Pro</option>
                <option value="gptimage">GPT Image</option>
                <option value="gptimage-large">GPT Image Large</option>
                <option value="zimage">Z Image</option>
                <option value="seedance">SeeDance</option>
                <option value="seedance-pro">SeeDance Pro</option>
              </select>
            </div>

            <button className="secondary" onClick={probeModels} disabled={loading} style={{ width: '100%', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.8rem', padding: '0.5rem', borderRadius: '0.5rem', marginBottom: '1.5rem', cursor: 'pointer' }}>
              {loading ? "Mengecek..." : "🔍 Cek Koneksi & Debug Model"}
            </button>

            {modelResults.length > 0 && (
              <div style={{ background: '#f1f5f9', padding: '1rem', borderRadius: '0.75rem', marginBottom: '1.5rem', fontSize: '0.75rem' }}>
                <p style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Status Model Akun Anda:</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem' }}>
                  {modelResults.map(m => (
                    <div key={m.name} style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
                      <div style={{ color: m.available ? '#10b981' : '#ef4444', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 'bold' }}>
                        {m.available ? (m.available === true ? '✅' : '❓') : '❌'} {m.name}
                      </div>
                      {!m.available && m.error && (
                        <div style={{ fontSize: '0.65rem', color: '#94a3b8', paddingLeft: '20px', whiteSpace: 'pre-wrap' }}>
                          Err: {m.error.includes("v1beta") ? "Model/API version mismatch" : m.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button className="primary" onClick={() => { saveSettings(); setStep("brainstorm"); }}>Simpan & Lanjut</button>
          </div>
        )}

        {step === "brainstorm" && (
          <div className="step-content">
            <p className="subtitle">Langkah 1: Tentukan Ide Video</p>
            <div className="form-group">
              <label>Apa tema video hari ini?</label>
              <input
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Contoh: 3 Tips Manajemen Waktu..."
              />
            </div>

            <div className="form-group">
              <label>Gaya Visual Gambar</label>
              <select
                className="input-field"
                value={imageStyle}
                onChange={(e) => setImageStyle(e.target.value)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', background: '#fff', marginBottom: '1.5rem' }}
              >
                <option value="Cinematic Digital">Cinematic Digital (Default)</option>
                <option value="Cute 3D Cartoon">Cute 3D Cartoon (Disney/Pixar)</option>
                <option value="Anime / Manga">Anime / Manga Style</option>
                <option value="Line Art Drawing">Line Art Drawing (Sketch)</option>
                <option value="Comic Book Art">Comic Book Art (Classic Comic)</option>
                <option value="Retro Pixel Art">Retro Pixel Art (8-Bit/16-Bit)</option>
                <option value="Oil Painting">Oil Painting (Classic texture)</option>
                <option value="Flat Vector">Flat Vector (Modern/Minimalist)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Folder Background (Roblox)</label>
              <div className="input-with-button">
                <input
                  type="text"
                  value={robloxPath}
                  onChange={(e) => setRobloxPath(e.target.value)}
                  placeholder="/Path/to/Roblox"
                />
                <button className="secondary-small" onClick={() => setShowPicker("roblox")}>Pilih</button>
              </div>
            </div>

            <div className="form-group">
              <label>Folder Karakter Berbicara</label>
              <div className="input-with-button">
                <input
                  type="text"
                  value={characterPath}
                  onChange={(e) => setCharacterPath(e.target.value)}
                  placeholder="/Path/to/Chars"
                />
                <button className="secondary-small" onClick={() => setShowPicker("character")}>Pilih</button>
              </div>
            </div>

            <div className="form-group">
              <label>Folder Aset CTA (Like, Sub, dll)</label>
              <div className="input-with-button">
                <input
                  type="text"
                  value={ctaPath}
                  onChange={(e) => setCtaPath(e.target.value)}
                  placeholder="/Path/to/CTA-Assets"
                />
                <button className="secondary-small" onClick={() => setShowPicker("cta")}>Pilih</button>
              </div>
            </div>

            <div className="form-group">
              <label>Folder Hasil Jadi (Output)</label>
              <div className="input-with-button">
                <input
                  type="text"
                  value={outputFolderPath}
                  onChange={(e) => setOutputFolderPath(e.target.value)}
                  placeholder="/Path/to/Output"
                />
                <button className="secondary-small" onClick={() => setShowPicker("output")}>Pilih</button>
              </div>
            </div>

            <button className="primary" onClick={handleBrainstorm} disabled={loading}>
              {loading ? "Menyusun Konsep..." : "Generate Konsep"}
            </button>
            <button className="secondary" style={{ width: '100%', background: 'none', border: '1px solid #e2e8f0', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.75rem', cursor: 'pointer' }} onClick={() => setStep("setup")}>Ganti Konfigurasi</button>
          </div>
        )}

        {step === "preview" && scriptPreview && (
          <div className="step-content">
            <p className="subtitle">Langkah 2: Review & Atur Layout</p>
            <div className="preview-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '1.5rem', borderRadius: '1rem', maxHeight: '250px', overflowY: 'auto' }}>
              <div style={{ color: '#1e293b', lineHeight: '1.6' }}>
                <h3 style={{ marginTop: '0', fontSize: '1rem' }}>Judul Video:</h3>
                <p style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0ea5e9', marginBottom: '1rem' }}>{scriptPreview.title}</p>

                <h3 style={{ fontSize: '1rem' }}>Narasi:</h3>
                <p style={{ fontSize: '0.9rem' }}>{scriptPreview.narrative}</p>
                <h3 style={{ fontSize: '1rem' }}>Rencana Gambar:</h3>
                <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem' }}>
                  {scriptPreview.segments.map((s: any, i: number) => (
                    <li key={i} style={{ marginBottom: '0.5rem' }}>
                      <strong>Segmen {i + 1}:</strong> {s.imagePrompt}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="settings-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '2rem' }}>
              <div>
                <label>Posisi Caption</label>
                <select
                  className="input-field"
                  value={captionPosition}
                  onChange={(e) => setCaptionPosition(e.target.value)}
                >
                  <option value="Center">Tengah (Center)</option>
                  <option value="Bottom">Bawah (Bottom)</option>
                  <option value="Top">Atas (Top)</option>
                </select>
              </div>
              <div>
                <label>Posisi Karakter</label>
                <select
                  className="input-field"
                  value={characterPosition}
                  onChange={(e) => setCharacterPosition(e.target.value)}
                >
                  <option value="Bottom Center">Bawah Tengah</option>
                  <option value="Bottom Left">Kiri Bawah</option>
                  <option value="Bottom Right">Kanan Bawah</option>
                </select>
              </div>

              <div style={{ gridColumn: 'span 2', marginTop: '1rem', background: '#1e293b', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #334155' }}>
                <label style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '1rem', display: 'block' }}>Gaya Subtitle & Font</label>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                  {["Futura", "Arial Black", "Impact"].map(f => (
                    <button
                      key={f}
                      onClick={() => setSelectedFont(f)}
                      className={selectedFont === f ? "primary-small" : "secondary-small"}
                      style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div style={{
                  background: '#0f172a',
                  height: '100px',
                  borderRadius: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px dashed #334155'
                }}>
                  <p style={{
                    color: 'yellow',
                    fontSize: '1.8rem',
                    fontWeight: '900',
                    letterSpacing: selectedFont === "Futura" ? '-0.05em' : 'normal',
                    textTransform: 'uppercase',
                    WebkitTextStroke: '1.5px black',
                    fontFamily: selectedFont === "Futura" ? "Impact, sans-serif" : (selectedFont === "Arial Black" ? "'Arial Black', sans-serif" : "Impact, sans-serif")
                  }}>
                    PREVIEW SUBTITLE
                  </p>
                </div>
              </div>
            </div>

            <button className="primary" onClick={handleGenerateAssets} disabled={loading}>
              {loading ? "Menyiapkan Aset..." : "Lanjut: Siapkan Aset"}
            </button>
            <button className="secondary" style={{ width: '100%', background: 'none', border: '1px solid #e2e8f0', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.75rem', cursor: 'pointer' }} onClick={() => setStep("brainstorm")}>Ganti Tema</button>
          </div>
        )}

        {step === "assets" && generatedAssets && (
          <div className="step-content">
            <p className="subtitle">Langkah 3: Tinjau Aset Gambar</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              {generatedAssets.imagePaths.map((img, i) => (
                <div key={i} style={{ borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid #e2e8f0', position: 'relative', height: '180px', background: '#f1f5f9' }}>
                  {img && img !== "" ? (
                    <img src={`/api/files?path=${encodeURIComponent(img)}`} alt={`Preview ${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1e293b', flexDirection: 'column', padding: '1rem' }}>
                      <span style={{ fontSize: '2rem' }}>🎬</span>
                      <p style={{ color: '#94a3b8', fontSize: '0.7rem', marginTop: '0.5rem', fontWeight: 'bold' }}>ASSET CTA LOKAL</p>
                      <p style={{ color: '#475569', fontSize: '0.6rem' }}>File akan digabung saat render</p>
                    </div>
                  )}
                  <div style={{ padding: '0.5rem', fontSize: '0.7rem', background: '#fff', borderTop: '1px solid #e2e8f0' }}>
                    <strong>Segmen {i + 1}</strong>
                  </div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1rem' }}>💡 Jika ada gambar yang kurang cocok, Anda bisa generate ulang semua aset.</p>
            <button className="primary" onClick={handleFinalRender} disabled={loading}>
              {loading ? "Sedang Merender..." : "Mulai Render Video"}
            </button>
            <button className="secondary" style={{ width: '100%', background: 'none', border: '1px solid #e2e8f0', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.75rem', cursor: 'pointer' }} onClick={handleGenerateAssets}>Generate Ulang Aset</button>
          </div>
        )}

        {step === "render" && result && (
          <div className="step-content text-center">
            <h2 style={{ color: '#38bdf8' }}>Video Siap!</h2>
            <p className="subtitle">File berhasil disimpan di:</p>
            <h2 style={{ color: '#0ea5e9', fontSize: '1.5rem', marginBottom: '1rem' }}>🎉 Video Siap!</h2>
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', padding: '1.5rem', borderRadius: '1rem', marginBottom: '2rem' }}>
              <p style={{ color: '#0369a1', fontSize: '0.9rem', marginBottom: '0.5rem' }}>File berhasil disimpan di:</p>
              <code style={{ wordBreak: 'break-all', fontSize: '0.8rem', color: '#0c4a6e' }}>{result.videoPath}</code>
            </div>
            <button className="primary" onClick={() => setStep("brainstorm")}>Buat Video Lain</button>
          </div>
        )}

        {status && !isProcessing && <div className={`status ${status ? 'active' : ''}`}><p>{status}</p></div>}
      </div>

      {isProcessing && (
        <div className="processing-overlay">
          <div className="processing-content">
            <div className="processing-status">
              {progress < 100 ? (
                <>Memproses <span className="loading-dots"></span></>
              ) : (
                <>Hampir Selesai!</>
              )}
            </div>
            <div className="processing-sub">{subStatus}</div>

            <div className="progress-outer">
              <div
                className="progress-inner"
                style={{ width: `${progress}%` }}
              ></div>
            </div>

            <div style={{ marginTop: '1.5rem', fontSize: '2.5rem', fontWeight: '900', color: '#38bdf8', letterSpacing: '-0.05em' }}>
              {progress}%
            </div>
          </div>
        </div>
      )}

      <div className="log-window">
        <h4>
          System Activity Log
          <span style={{ fontSize: '0.6rem', color: '#64748b' }}>{logs.length} entries</span>
        </h4>
        {logs.length === 0 && <p style={{ color: '#475569', fontStyle: 'italic' }}>Belum ada aktivitas...</p>}
        {logs.map((log, i) => (
          <div key={i} className={`log-entry ${log.type}`}>
            <time>{log.time}</time>
            {log.msg}
          </div>
        ))}
      </div>

      {showPicker && (
        <FolderPicker
          initialPath={
            showPicker === "roblox" ? robloxPath :
              showPicker === "character" ? characterPath :
                showPicker === "cta" ? ctaPath :
                  outputFolderPath
          }
          onSelect={(path) => {
            if (showPicker === "roblox") setRobloxPath(path);
            else if (showPicker === "character") setCharacterPath(path);
            else if (showPicker === "cta") setCtaPath(path);
            else setOutputFolderPath(path);
            setShowPicker(null);
          }}
          onClose={() => setShowPicker(null)}
        />
      )}
    </main>
  );
}
