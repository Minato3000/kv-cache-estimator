export const isValidModelId = (id) => /^[a-zA-Z0-9._\-\/]+\/[a-zA-Z0-9._\-\/]+$/.test(id.trim());

export const fmtBytes = (bytes) => {
  const gb = bytes / (1024 ** 3);
  const mb = bytes / (1024 ** 2);
  return gb >= 1 ? `${gb.toFixed(3)} GiB` : `${mb.toFixed(2)} MiB`;
};

export const clamp = (val, min, max) => Math.min(Math.max(val, min), max);