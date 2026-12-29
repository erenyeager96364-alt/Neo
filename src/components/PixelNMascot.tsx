interface PixelNMascotProps {
  size?: 'sm' | 'md' | 'lg';
  fast?: boolean;
  darkMode?: boolean;
  className?: string;
}

export function PixelNMascot({
  size = 'lg',
  fast = false,
  darkMode = true,
  className = '',
}: PixelNMascotProps) {
  const widthPx = size === 'sm' ? 28 : size === 'md' ? 76 : 112;
  const heightPx = size === 'sm' ? 18 : size === 'md' ? 48 : 72;

  const body = darkMode ? '#3B82F6' : '#2563EB';
  const bodyShade = darkMode ? '#2563EB' : '#1D4ED8';
  const highlight = darkMode ? '#93C5FD' : '#60A5FA';
  const cheek = darkMode ? '#60A5FA' : '#3B82F6';
  const eye = '#0B1220';
  const foot = darkMode ? '#1D4ED8' : '#1E40AF';
  const tail1 = darkMode ? '#7F98BD' : '#64748B';
  const tail2 = darkMode ? '#9EB7DA' : '#7B8FA8';
  const tail3 = darkMode ? '#B7CCF0' : '#94A3B8';
  const tailTip = darkMode ? '#60A5FA' : '#3B82F6';
  const shadowColor = darkMode ? 'rgba(59, 130, 246, 0.34)' : 'rgba(29, 78, 216, 0.28)';

  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex flex-col items-center justify-end select-none ${className}`}
      style={{ width: widthPx, height: heightPx + (size === 'sm' ? 0 : 8) }}
    >
      <svg
        viewBox="0 0 22 14"
        width={widthPx}
        height={heightPx}
        shapeRendering="crispEdges"
        className={`block overflow-visible ${
          fast ? 'animate-pixel-hop-fast' : 'animate-pixel-hop'
        }`}
      >
        {/* Subtle trailing pixel code-staircase tail (right side) */}
        <g className="animate-pixel-tail">
          <rect x="13" y="9" width="2" height="1" fill={tail1} />
          <rect x="15" y="8" width="1" height="1" fill={tail1} />
          <rect x="16" y="7" width="1" height="1" fill={tail2} />
          <rect x="17" y="6" width="1" height="1" fill={tail3} />
          <rect x="18" y="5" width="1" height="1" fill={tailTip} />
        </g>

        {/* Main blocky pixelated "N" body */}
        <g>
          {/* Left vertical pillar of N */}
          <rect x="2" y="2" width="3" height="8" fill={body} />
          <rect x="2" y="2" width="3" height="1" fill={highlight} />

          {/* Diagonal bridge of N */}
          <rect x="5" y="3" width="2" height="3" fill={body} />
          <rect x="5" y="3" width="1" height="1" fill={highlight} />
          <rect x="7" y="5" width="2" height="3" fill={bodyShade} />
          <rect x="9" y="6" width="1" height="3" fill={bodyShade} />

          {/* Right vertical pillar of N */}
          <rect x="10" y="2" width="3" height="8" fill={body} />
          <rect x="10" y="2" width="3" height="1" fill={highlight} />

          {/* Tiny front nub and bottom corner shading */}
          <rect x="2" y="9" width="1" height="1" fill={bodyShade} />
          <rect x="12" y="9" width="1" height="1" fill={bodyShade} />
          <rect x="13" y="6" width="1" height="2" fill={cheek} />
        </g>

        {/* Cute blinking pixel eyes */}
        <g className="animate-pixel-blink">
          <rect x="3" y="5" width="1" height="1" fill={eye} />
          <rect x="11" y="5" width="1" height="1" fill={eye} />
        </g>

        {/* Alternating animated walking pixel feet */}
        <g className="animate-pixel-step-a">
          <rect x="2" y="10" width="1" height="2" fill={foot} />
          <rect x="10" y="10" width="1" height="2" fill={foot} />
        </g>
        <g className="animate-pixel-step-b">
          <rect x="4" y="10" width="1" height="2" fill={foot} />
          <rect x="12" y="10" width="1" height="2" fill={foot} />
        </g>
      </svg>

      {size !== 'sm' && (
        <div
          className="animate-pixel-shadow"
          style={{
            width: '56%',
            height: 6,
            marginTop: -2,
            borderRadius: 9999,
            background: shadowColor,
            filter: 'blur(3px)',
          }}
        />
      )}
    </div>
  );
}
