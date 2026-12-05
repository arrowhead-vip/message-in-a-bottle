// The glass bottle drawing, shared by the cast animation and the shore.
// `glass` is a Tailwind text colour (the bottle uses currentColor).
export default function Bottle({ className = "", corked = true, glass = "text-cyan-200/70" }) {
  return (
    <svg viewBox="0 0 64 96" className={`${glass} ${className}`} fill="none" aria-hidden="true">
      {corked && <rect x="27" y="0" width="10" height="8" rx="2" fill="#b98b5e" />}
      <path
        d="M26 6h12v10l4 8v56a8 8 0 01-8 8H30a8 8 0 01-8-8V24l4-8V6z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {/* highlight */}
      <path d="M27 30v44" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" strokeLinecap="round" />
      {/* rolled note */}
      <rect x="25" y="44" width="16" height="16" rx="2" fill="#efe6cf" fillOpacity="0.75" />
      <path d="M28 50h10M28 54h7" stroke="#8a7a5c" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}
