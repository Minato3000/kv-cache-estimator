type ModelSearchProps = {
  modelId: string;
  onModelIdChange: (value: string) => void;
  hfToken: string;
  onHfTokenChange: (value: string) => void;
  onFetch: () => void;
  loading: boolean;
  error?: string;
};

export function ModelSearch({
  modelId,
  onModelIdChange,
  hfToken,
  onHfTokenChange,
  onFetch,
  loading,
  error,
}: ModelSearchProps) {
  return (
    <div className="card fade-up" style={{ padding: "18px 20px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="var(--accent-1)" strokeWidth="1.5" />
          <path d="M11 11l3 3" stroke="var(--accent-1)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="label-xs">Model</span>
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        {/* Inputs column */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <input
            id="model-id-input"
            type="text"
            value={modelId}
            onChange={(e) => onModelIdChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !loading && modelId.trim() && onFetch()}
            placeholder="meta-llama/Meta-Llama-3-8B"
            className="input"
          />
          <input
            id="hf-token-input"
            type="password"
            value={hfToken}
            onChange={(e) => onHfTokenChange(e.target.value)}
            placeholder="HuggingFace Token (optional, for gated models)"
            className="input"
          />
        </div>

        {/* Fetch button */}
        <div style={{ display: "flex", alignItems: "flex-start", paddingTop: 1 }}>
          <button
            id="fetch-model-btn"
            className="btn-primary"
            onClick={onFetch}
            disabled={loading || !modelId.trim()}
            style={{ height: 42, whiteSpace: "nowrap" }}
          >
            {loading ? (
              <>
                <svg
                  width="13" height="13" viewBox="0 0 24 24" fill="none"
                  style={{ animation: "spin 1s linear infinite" }}
                >
                  <circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,.3)" strokeWidth="3" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                </svg>
                Fetching…
              </>
            ) : (
              <>
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2v8M4 6l4 4 4-4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M2 13h12" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Fetch Model
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginTop: 12,
            padding: "10px 14px",
            borderRadius: "var(--radius)",
            border: "1px solid rgba(244,63,94,.3)",
            background: "rgba(244,63,94,.08)",
            fontSize: 12.5,
            color: "var(--red)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
            <path d="M8 5v4M8 11v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {error}
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}