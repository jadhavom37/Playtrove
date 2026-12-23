/* Small pictures for the arcade tiles, drawn on a 120 by 80 canvas. */
const dots = (points, fill, r = 5) =>
  points.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={fill} />);

const ART = {
  ludo: {
    background: "#f6f1e4",
    picture: (
      <>
        <path d="M20 0h34v34H20z" fill="#e5533d" />
        <path d="M66 0h34v34H66z" fill="#3fa66b" />
        <path d="M66 46h34v34H66z" fill="#f2b632" />
        <path d="M20 46h34v34H20z" fill="#4a8fe0" />
        {dots([[37, 17], [83, 17], [83, 63], [37, 63]], "#f6f1e4", 10)}
        <path d="M60 26l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#24100a" />
      </>
    ),
  },
  "snakes-and-ladders": {
    background: "#f6e3b8",
    picture: (
      <>
        <path
          d="M22 74 46 8M34 78 58 12M27 61l12 4M32 47l12 4M37 33l12 4M42 19l12 4"
          stroke="#8a5a2b"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M98 14C70 20 108 38 84 46S72 66 92 70"
          fill="none"
          stroke="#2f8f5b"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {dots([[96, 13]], "#fff", 2)}
      </>
    ),
  },
  snake: {
    background: "#1d3a34",
    picture: (
      <>
        <path
          d="M20 60h30V36h28"
          fill="none"
          stroke="#8fd694"
          strokeWidth="12"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {dots([[78, 36]], "#ffcf5c", 8)}
        {dots([[100, 36]], "#ff6f59", 6)}
      </>
    ),
  },
  2048: {
    background: "#7a3f2a",
    picture: (
      <g fontSize="17" fontWeight="700" textAnchor="middle" fill="#24100a">
        <path d="M27 9h30v30H27z" fill="#f3ead7" />
        <path d="M63 9h30v30H63z" fill="#ffc27a" />
        <path d="M27 43h30v30H27z" fill="#ff8552" />
        <path d="M63 43h30v30H63z" fill="#ffcf5c" />
        <text x="42" y="30">2</text>
        <text x="78" y="30">0</text>
        <text x="42" y="64">4</text>
        <text x="78" y="64">8</text>
      </g>
    ),
  },
  "four-in-a-row": {
    background: "#2f6d8f",
    picture: (
      <>
        {dots([[24, 16], [48, 16], [72, 16], [24, 40], [48, 40]], "#0e1a21", 9)}
        {dots([[96, 16], [72, 40], [48, 64]], "#ff8552", 9)}
        {dots([[96, 40], [72, 64], [96, 64], [24, 64]], "#ffcf5c", 9)}
      </>
    ),
  },
  "tic-tac-toe": {
    background: "#5a3f73",
    picture: (
      <g fill="none" stroke="#f6f1e4" strokeWidth="4" strokeLinecap="round">
        <path d="M48 10v60M72 10v60M28 30h64M28 50h64" />
        <path d="M31 13l10 10M41 13 31 23M55 35l10 10M65 35 55 45" stroke="#ff8552" />
        <circle cx="84" cy="18" r="6" stroke="#ffcf5c" />
        <circle cx="36" cy="62" r="6" stroke="#ffcf5c" />
      </g>
    ),
  },
  memory: {
    background: "#24564f",
    picture: (
      <>
        <rect x="16" y="16" width="34" height="48" rx="5" fill="#0e1a21" />
        <rect x="43" y="12" width="34" height="48" rx="5" fill="#ffcf5c" transform="rotate(6 60 40)" />
        <rect x="70" y="16" width="34" height="48" rx="5" fill="#ffcf5c" transform="rotate(12 87 40)" />
        <path d="M87 30l3 8 8 2-8 3-3 8-3-8-8-3 8-2z" fill="#24100a" />
        <path d="M59 26l3 8 8 2-8 3-3 8-3-8-8-3 8-2z" fill="#24100a" />
      </>
    ),
  },
  minesweeper: {
    background: "#35586a",
    picture: (
      <>
        <path
          d="M60 12v56M32 40h56M40 20l40 40M80 20 40 60"
          stroke="#0e1a21"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {dots([[60, 40]], "#0e1a21", 19)}
        {dots([[53, 33]], "#f6f1e4", 4)}
      </>
    ),
  },
};

function ArcadeArt({ slug }) {
  const { background, picture } = ART[slug];
  return (
    <svg
      viewBox="0 0 120 80"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: "block", width: "100%", background }}
      aria-hidden="true"
    >
      {picture}
    </svg>
  );
}

export default ArcadeArt;
