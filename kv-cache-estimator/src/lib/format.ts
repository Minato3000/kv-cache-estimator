export function bytesToMB(bytes: number) {
  return bytes / (1024 * 1024);
}

export function bytesToGB(bytes: number) {
  return bytes / (1024 * 1024 * 1024);
}

export function mbToBytes(mb: number) {
  return mb * 1024 * 1024;
}

export function formatGB(value: number, digits = 2) {
  return `${value.toFixed(digits)} GB`;
}

export function formatMB(value: number, digits = 2) {
  return `${value.toFixed(digits)} MB`;
}

export function formatParams(value?: number) {
  if (!value || Number.isNaN(value)) return "N/A";
  if (value >= 1e12) return `${(value / 1e12).toFixed(2)} T`;
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)} B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)} M`;
  return `${value}`;
}