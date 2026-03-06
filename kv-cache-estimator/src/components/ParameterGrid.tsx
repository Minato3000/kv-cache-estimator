import type { ModelMetadata } from "../types";
import { formatParams } from "../lib/format";

type ParameterGridProps = {
  metadata: ModelMetadata | null;
};

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
      <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
        {label}
      </div>
      <div className="mt-2 text-2xl font-medium text-slate-100 break-words">
        {value}
      </div>
    </div>
  );
}

export function ParameterGrid({ metadata }: ParameterGridProps) {
  if (!metadata) {
    return (
      <div className="border border-dashed border-slate-700 bg-slate-900 p-6 rounded-sm text-slate-400">
        No model metadata loaded yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
        <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          Model ID
        </div>
        <div className="mt-2 text-lg font-medium text-slate-100">
          {metadata.modelId}
        </div>
        <div className="mt-2 text-sm text-slate-400">
          Type: {metadata.modelType ?? "N/A"}
        </div>
        <div className="text-sm text-slate-400">
          Parameter Source: {metadata.parameterCountSource ?? "unknown"}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard label="Layers" value={metadata.numHiddenLayers ?? "N/A"} />
        <StatCard label="Hidden Size" value={metadata.hiddenSize ?? "N/A"} />
        <StatCard label="Attention Heads" value={metadata.numAttentionHeads ?? "N/A"} />
        <StatCard label="KV Heads" value={metadata.numKeyValueHeads ?? "N/A"} />
        <StatCard
          label="Max Position Embeddings"
          value={metadata.maxPositionEmbeddings ?? "N/A"}
        />
        <StatCard
          label="Parameters"
          value={formatParams(metadata.parameterCount)}
        />
      </div>
    </div>
  );
}