// Client display defaults; not a certification policy or an active overlay.
export const TRUST_SIGNAL_DEFAULTS = Object.freeze({
  position: "rt",
  duration_ms: 5000,
  size: "small",
  width_dp: 24,
  height_dp: 56,
  enabled_signals: Object.freeze(["GRAY","GREEN","YELLOW","RED"]),
  colors: Object.freeze({GRAY:"#FFFFFF",GREEN:"#22C55E",YELLOW:"#FACC15",RED:"#EF4444"})
});
