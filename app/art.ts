const HUES: Record<string, number> = { Music: 12, Comedy: 45, Tech: 220, "Food & drink": 28, Sports: 150, Art: 290, Parties: 330 };
export const artBg = (category: string, seed: string) => {
  let h = HUES[category] ?? 340;
  for (const c of seed) h = (h + c.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h} 70% 58%), hsl(${(h + 30) % 360} 60% 28%))`;
};
