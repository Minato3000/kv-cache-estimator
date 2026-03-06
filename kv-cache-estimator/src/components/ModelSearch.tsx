type ModelSearchProps = {
  modelId: string;
  onModelIdChange: (value: string) => void;
  onFetch: () => void;
  loading: boolean;
  error?: string;
};

export function ModelSearch({
  modelId,
  onModelIdChange,
  onFetch,
  loading,
  error,
}: ModelSearchProps) {
  return (
    <div className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
      <div className="flex flex-col gap-3 md:flex-row">
        <input
          type="text"
          value={modelId}
          onChange={(e) => onModelIdChange(e.target.value)}
          placeholder="meta-llama/Meta-Llama-3-8B"
          className="flex-1 bg-slate-950 border border-slate-700 px-3 py-2 rounded-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-blue-500"
        />

        <button
          onClick={onFetch}
          disabled={loading || !modelId.trim()}
          className="px-4 py-2 border border-slate-700 rounded-sm bg-blue-600 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-500 transition-colors"
        >
          {loading ? "Fetching..." : "Fetch Model"}
        </button>
      </div>

      {error ? (
        <div className="mt-3 border border-red-700 bg-red-950 px-3 py-2 rounded-sm text-sm text-red-300">
          {error}
        </div>
      ) : null}
    </div>
  );
}