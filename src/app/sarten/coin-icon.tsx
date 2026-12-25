/** Moneda dorada con un huevo grabado. */
export function CoinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <path fill="#3a2030" d="M4 0h4v1h2v1h1v2h1v4h-1v2h-1v1H8v1H4v-1H2v-1H1V8H0V4h1V2h1V1h2z" />
      <path fill="#f8b800" d="M4 1h4v1h2v2h1v4h-1v2H8v1H4v-1H2V8H1V4h1V2h2z" />
      <path fill="#fce08c" d="M4 1h4v1H4zM2 2h2v1H3v1H2zM1 4h1v4H1z" />
      <path fill="#fff8e4" d="M5 3h2v1h1v4H7v1H5V8H4V4h1z" />
    </svg>
  );
}
