// Line-art glass bottle, shared by the cast animation and the shore.
// `glass` is a Tailwind text colour (the drawing uses currentColor).
export default function Bottle({ className = "", corked = true, note = true, glass = "text-cyan-200/70" }) {
  return (
    <svg
      viewBox="0 0 64 96"
      className={`${glass} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {corked && <path d="M28 7V2h8v5" />}
      <path d="M26 8h12v9l4 8v55a8 8 0 01-8 8H30a8 8 0 01-8-8V25l4-8V8z" fill="currentColor" fillOpacity="0.06" />
      <path d="M27 32v40" strokeOpacity="0.45" />
      {/* rolled note inside */}
      {note && (
        <>
      <rect x="28.5" y="43" width="11" height="17" rx="5.5" strokeOpacity="0.75" />
      <path d="M31.5 48.5h5M31.5 52h5M31.5 55.5h3" strokeOpacity="0.5" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}
