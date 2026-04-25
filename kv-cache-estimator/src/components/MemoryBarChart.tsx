import type { GPU, MemoryBreakdown } from "../types";

type MemoryBarChartProps = {
  result: MemoryBreakdown | null;
  gpu: GPU | null;
  gpuCount?: number;
  modelPrecision?: string;
  kvPrecision?: string;
};

export function MemoryBarChart({
  result,
  gpu,
  gpuCount = 1,
  modelPrecision,
  kvPrecision,
}: MemoryBarChartProps) {
  if (!result || !gpu) {
    return null;
  }

  const capacityMB = gpu.availableVRAMMB;
  const perGpuWeightsMB = result.weightsMB / gpuCount;
  const perGpuKvCacheMB = result.kvCacheMB / gpuCount;
  const perGpuTotalMB = result.totalMB / gpuCount;

  const weightsPct = Math.max(0, Math.min(100, (perGpuWeightsMB / capacityMB) * 100));
  const kvPct = Math.max(0, Math.min(100 - weightsPct, (perGpuKvCacheMB / capacityMB) * 100));
  const usedPct = Math.max(0, Math.min(100, (perGpuTotalMB / capacityMB) * 100));
  const freePct = Math.max(0, 100 - usedPct);

  return (
    <div className="card fade-up" style={{ padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M2 13V3a1 1 0 011-1h10a1 1 0 011 1v10a1 1 0 01-1 1H3a1 1 0 01-1-1z" stroke="var(--accent-1)" strokeWidth="1.5" />
              <path d="M5 10v1M8 8v3M11 6v5" stroke="var(--accent-1)" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="label-xs">VRAM Utilization {gpuCount > 1 ? `(${gpuCount}x TP)` : ""}</span>
          </div>
          <div style={{ marginTop: 6, fontSize: 14, fontWeight: 500, color: "var(--text)" }}>
            {gpu.model} <span style={{ color: "var(--text-muted)", fontSize: 12 }}>({gpu.availableVRAMGB} per GPU)</span>
          </div>
        </div>
        <div className={`badge badge-${result.status}`}>
          {result.status}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {Array.from({ length: gpuCount }).map((_, i) => (
          <div key={i}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>
              <span>GPU {i}</span>
              <span>{capacityMB > 0 ? ((perGpuTotalMB / capacityMB) * 100).toFixed(1) : 0}% Used</span>
            </div>
            <div className="vram-track">
              <div className="vram-weights" style={{ width: `${weightsPct}%` }} title={`Weights: ${(perGpuWeightsMB / 1024).toFixed(2)} GB`} />
              <div className="vram-kv" style={{ width: `${kvPct}%` }} title={`KV Cache: ${(perGpuKvCacheMB / 1024).toFixed(2)} GB`} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 16, marginTop: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)" }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: "linear-gradient(90deg, var(--accent-1), #0ea5e9)" }} />
          Weights ({(result.weightsGB).toFixed(2)} GB)
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)" }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: "linear-gradient(90deg, var(--accent-2), var(--accent-3))" }} />
          KV Cache ({(result.kvCacheGB).toFixed(2)} GB)
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)" }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: "var(--bg-2)", border: "1px solid var(--border)" }} />
          Free ({(result.remainingGB).toFixed(2)} GB)
        </div>
      </div>

      <div className="divider" style={{ margin: "20px 0" }} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
         <div className="stat-chip" style={{ flex: "1 1 100px" }}>
            <div className="chip-label">Est. Total VRAM</div>
            <div className="chip-value">{result.totalGB.toFixed(2)} GB</div>
         </div>
         <div className="stat-chip" style={{ flex: "1 1 100px" }}>
            <div className="chip-label">Model Precision</div>
            <div className="chip-value">{modelPrecision ?? "N/A"}</div>
         </div>
         <div className="stat-chip" style={{ flex: "1 1 100px" }}>
            <div className="chip-label">KV Precision</div>
            <div className="chip-value">{kvPrecision ?? modelPrecision ?? "N/A"}</div>
         </div>
      </div>

      {result.warnings.length > 0 && (
        <div style={{ marginTop: 16, padding: "12px 16px", borderRadius: "var(--radius)", background: "var(--yellow-glow)", border: "1px solid rgba(245,158,11,.2)" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--yellow)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 6 }}>
            Warnings
          </div>
          <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: "#fcd34d", display: "flex", flexDirection: "column", gap: 4 }}>
            {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}