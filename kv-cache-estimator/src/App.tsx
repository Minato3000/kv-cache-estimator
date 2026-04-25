import { useState, useEffect } from "react";
import { ModelSearch } from "./components/ModelSearch";
import { ParameterGrid } from "./components/ParameterGrid";
import { InferenceControls } from "./components/InferenceControls";
import { GPUSelector } from "./components/GPUSelector";
import { MemoryBarChart } from "./components/MemoryBarChart";
import { DockerCommandGenerator } from "./components/DockerCommandGenerator";
import { flatGpuData } from "./data/gpuData";
import { defaultInferenceSettings } from "./lib/defaults";
import { fetchHFModelMetadata } from "./lib/hf";
import { useMemoryCalc } from "./hooks/useMemoryCalc";
import type { GPU, ModelMetadata } from "./types";

export default function App() {
  const [modelId, setModelId] = useState(
    () => localStorage.getItem("kv-estimator-modelId") || "mistralai/Mistral-Small-3.2-24B-Instruct-2506"
  );
  const [hfToken, setHfToken] = useState(() => localStorage.getItem("kv-estimator-hfToken") || "");
  const [metadata, setMetadata] = useState<ModelMetadata | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const initialGpuModel = localStorage.getItem("kv-estimator-gpuModel");
  const [gpu, setGpu] = useState<GPU | null>(
    flatGpuData.find((g) => g.model === initialGpuModel) ?? flatGpuData[0] ?? null
  );
  const [gpuCount, setGpuCount] = useState(() => Number(localStorage.getItem("kv-estimator-gpuCount")) || 1);
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem("kv-estimator-settings");
    return saved ? JSON.parse(saved) : defaultInferenceSettings;
  });

  useEffect(() => {
    localStorage.setItem("kv-estimator-modelId", modelId);
    localStorage.setItem("kv-estimator-hfToken", hfToken);
    if (gpu) localStorage.setItem("kv-estimator-gpuModel", gpu.model);
    localStorage.setItem("kv-estimator-gpuCount", String(gpuCount));
    localStorage.setItem("kv-estimator-settings", JSON.stringify(settings));
  }, [modelId, hfToken, gpu, gpuCount, settings]);

  const result = useMemoryCalc(metadata, settings, gpu, gpuCount);

  const handleFetchModel = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchHFModelMetadata(modelId.trim(), hfToken.trim());
      setMetadata(data);
    } catch (err) {
      setMetadata(null);
      setError(err instanceof Error ? err.message : "Failed to fetch model metadata.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const config = { modelId, gpuCount, settings };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vllm-config.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "var(--bg)",
        color: "var(--text)",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      {/* ── Top bar ─────────────────────────────────────────── */}
      <header
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          height: 52,
          borderBottom: "1px solid var(--border)",
          background: "rgba(8,11,18,.85)",
          backdropFilter: "blur(12px)",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Logo mark */}
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <rect width="22" height="22" rx="6" fill="url(#lg)" />
            <path d="M6 15.5L11 6.5L16 15.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M7.5 13h7" stroke="rgba(255,255,255,.5)" strokeWidth="1.5" strokeLinecap="round" />
            <defs>
              <linearGradient id="lg" x1="0" y1="0" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#005B41" />
                <stop offset="0.5" stopColor="#008170" />
                <stop offset="1" stopColor="#FFB7C5" />
              </linearGradient>
            </defs>
          </svg>
          <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: "-.02em" }}>
            KV Cache <span className="gradient-text">Estimator</span>
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: "var(--text-muted)", marginRight: 4 }}>
            vLLM deployment calculator
          </span>
          <button id="export-json-btn" className="btn-ghost" onClick={handleExport}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M8 11V3M4 8l4 4 4-4M2 14h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Export JSON
          </button>
        </div>
      </header>

      {/* ── Body ─────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* LEFT: main workspace */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <ModelSearch
            modelId={modelId}
            onModelIdChange={setModelId}
            hfToken={hfToken}
            onHfTokenChange={setHfToken}
            onFetch={handleFetchModel}
            loading={loading}
            error={error}
          />

          <ParameterGrid metadata={metadata} />

          <MemoryBarChart
            result={result}
            gpu={gpu}
            gpuCount={gpuCount}
            modelPrecision={settings.precision}
            kvPrecision={settings.kvPrecision ?? settings.precision}
          />

          <DockerCommandGenerator
            modelId={modelId}
            hfToken={hfToken}
            gpuCount={gpuCount}
            settings={settings}
            result={result}
            gpu={gpu}
          />

          {/* bottom padding so last card isn't clipped */}
          <div style={{ height: 8 }} />
        </div>

        {/* RIGHT: inspector */}
        <div
          style={{
            width: 380,
            flexShrink: 0,
            borderLeft: "1px solid var(--border)",
            background: "rgba(13,17,23,.7)",
            backdropFilter: "blur(8px)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "14px 20px",
              borderBottom: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="var(--accent-1)" strokeWidth="1.5" />
              <path d="M8 5v4M8 11v.5" stroke="var(--accent-1)" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="label-xs" style={{ color: "var(--text-dim)" }}>
              Inspector
            </span>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
            <GPUSelector
              gpus={flatGpuData}
              selectedGpu={gpu}
              onSelect={setGpu}
              gpuCount={gpuCount}
              onCountChange={setGpuCount}
            />
            <InferenceControls settings={settings} onChange={setSettings} />
          </div>
        </div>
      </div>
    </div>
  );
}