export const AGENT_STATES = Object.freeze(["offline", "online", "paused", "error"]);
export const MINING_DEFAULTS = Object.freeze({
  enabled: false,
  maxCpuPercent: 50,
  maxGpuTemperatureC: 75,
  maxCpuTemperatureC: 80
});

export function isValidAgentId(value) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{8,80}$/.test(value);
}
