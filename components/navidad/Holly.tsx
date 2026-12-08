/** Ramita de acebo y bayas de las esquinas del cartel (decorativa). */
export function Holly({ className = '' }: { className?: string }) {
  const leaf = (x: number, y: number, r: number, k: number) => (
    <ellipse key={k} cx={x} cy={y} rx="6" ry="17" transform={`rotate(${r} ${x} ${y})`} fill={k % 2 ? '#5E7A3A' : '#46612C'} />
  );
  return (
    <svg viewBox="0 0 140 140" className={className} aria-hidden="true" focusable="false">
      <path d="M8 132 C 40 96, 76 60, 128 14" stroke="#4A5E2E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {[[26, 108, -50], [44, 88, 30], [52, 82, -60], [70, 64, 25], [80, 56, -65], [98, 40, 20], [108, 32, -60], [34, 100, 35]].map(([x, y, r], i) => leaf(x, y, r, i))}
      {[[60, 90], [66, 98], [56, 98]].map(([x, y], i) => (
        <g key={i}><circle cx={x} cy={y} r="5.5" fill="#B3262B" /><circle cx={x - 1.6} cy={y - 1.8} r="1.4" fill="#E8777A" /></g>
      ))}
    </svg>
  );
}
