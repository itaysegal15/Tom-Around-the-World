/* Optional per-country tuning of how a flag is laid over the country's shape.
   sx / sy: stretch the flag wider / taller than the automatic fit (1 = automatic)
   ox / oy: move the flag by a fraction of its size (positive = right / down)
   The automatic fit already uses the main landmass and where its land really is. */
window.KQ = window.KQ || {};
KQ.FLAG_UV = {
  ru: { sy: 0.92, oy: 0.03 }, // keep all three stripes across the mainland
  no: { sx: 1.25, ox: 0.06 }, // thin country: widen so the cross stays visible
  cl: { sx: 2.4, ox: 0.2, noCenter: true }, // very thin: show the blue square and the star on the land
  jp: { sx: 0.8, sy: 0.8 },   // keep the red sun on Honshu
};
