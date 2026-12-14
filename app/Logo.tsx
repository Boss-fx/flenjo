export default function Logo({ size = 34, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="logo" style={{ color: light ? "#fbeeea" : undefined }}>
      <svg viewBox="-70 -86 140 172" width={size * 0.82} height={size} aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: `<rect x="-62" y="-80" width="124" height="160" rx="24" fill="#8c1d4f"/><circle cx="-62" cy="0" r="15" fill="${light ? "#4a0f2c" : "var(--bg)"}"/><circle cx="62" cy="0" r="15" fill="${light ? "#4a0f2c" : "var(--bg)"}"/><path d="M0 56 L0 -40" stroke="#fbeeea" stroke-width="5" stroke-linecap="round"/><g transform="translate(-2,42) rotate(-30) scale(.86)"><path d="M0 0 C-27 -20 -25 -58 0 -80 C25 -58 27 -20 0 0Z" fill="#fbeeea"/><path d="M0 -6 Q-2 -40 0 -72" fill="none" stroke="#8c1d4f" stroke-width="2" opacity=".35"/></g><g transform="translate(2,42) rotate(30) scale(.86)"><path d="M0 0 C-27 -20 -25 -58 0 -80 C25 -58 27 -20 0 0Z" fill="#f4cfc8"/><path d="M0 -6 Q-2 -40 0 -72" fill="none" stroke="#8c1d4f" stroke-width="2" opacity=".35"/></g><circle cx="0" cy="-50" r="10" fill="#d9a441"/>` }} />
      flenjo
    </span>
  );
}
