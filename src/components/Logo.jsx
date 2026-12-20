export default function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="10" width="50" height="50" fill="#000" />
      <rect x="4" y="4" width="50" height="50" fill="#FFE14D" stroke="#000" strokeWidth="4" />
      <g fill="none" stroke="#000" strokeWidth="4.5" strokeLinecap="square">
        <path d="M24 16h-3a3 3 0 0 0-3 3v7l-4 3 4 3v7a3 3 0 0 0 3 3h3" />
        <path d="M34 16h3a3 3 0 0 1 3 3v7l4 3-4 3v7a3 3 0 0 1-3 3h-3" />
      </g>
    </svg>
  );
}
