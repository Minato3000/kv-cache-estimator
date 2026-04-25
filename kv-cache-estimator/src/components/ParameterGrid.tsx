import type { ModelMetadata } from "../types";
import { formatParams } from "../lib/format";

type ParameterGridProps = {
  metadata: ModelMetadata | null;
};

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card-inner fade-up" style={{ padding: "16px", flex: "1 1 180px", minWidth: 0 }}>
      <div className="label-xs">{label}</div>
      <div style={{ marginTop: "6px", fontSize: "18px", fontWeight: 600, wordBreak: "break-word" }}>
        {value}
      </div>
    </div>
  );
}

export function ParameterGrid({ metadata }: ParameterGridProps) {
  if (!metadata) {
    return (
      <div className="empty-state fade-up">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7c-2 0-3 1-3 3z" stroke="var(--border-hover)" strokeWidth="1.5" />
          <path d="M9 12h6M9 16h3" stroke="var(--border-hover)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>Enter a model ID to load its architecture details</span>
      </div>
    );
  }

  return (
    <div className="card fade-up" style={{ padding: "20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <rect x="2" y="2" width="12" height="12" rx="2" stroke="var(--accent-2)" strokeWidth="1.5" />
          <path d="M6 8h4M8 6v4" stroke="var(--accent-2)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="label-xs">Architecture</span>
      </div>

      <div style={{ marginBottom: "20px", padding: "16px", background: "var(--bg-2)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
        <div className="label-xs">Model ID</div>
        <div style={{ marginTop: "6px", fontSize: "15px", fontWeight: 500, color: "var(--text)", wordBreak: "break-all" }}>
          {metadata.modelId}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", marginTop: "10px", fontSize: "12px", color: "var(--text-muted)" }}>
          <span>Type: <span style={{ color: "var(--text-dim)" }}>{metadata.modelType ?? "N/A"}</span></span>
          <span>Source: <span style={{ color: "var(--text-dim)" }}>{metadata.parameterCountSource ?? "unknown"}</span></span>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
        <StatCard label="Parameters" value={formatParams(metadata.parameterCount)} />
        <StatCard label="Layers" value={metadata.numHiddenLayers ?? "N/A"} />
        <StatCard label="Hidden Size" value={metadata.hiddenSize ?? "N/A"} />
        <StatCard label="Attn Heads" value={metadata.numAttentionHeads ?? "N/A"} />
        <StatCard label="KV Heads" value={metadata.numKeyValueHeads ?? "N/A"} />
        <StatCard label="Max Pos Embed" value={metadata.maxPositionEmbeddings ?? "N/A"} />
      </div>
    </div>
  );
}