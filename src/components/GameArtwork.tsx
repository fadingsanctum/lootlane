import { useEffect, useState } from 'react';

interface GameArtworkProps {
  imagePath: string | null;
  title: string;
  accentHex?: string;
  className?: string;
  subtitle?: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function GameArtwork({
  imagePath,
  title,
  accentHex = '#B94C57',
  className = '',
  subtitle,
}: GameArtworkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imagePath]);

  if (imagePath && !failed) {
    return (
      <img
        src={imagePath}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const seed = hashSeed(title);
  const rotation = (seed % 50) - 25;
  const cx = 55 + (seed % 25);
  const cy = 35 + ((seed >> 3) % 30);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#211C20] ${className}`}
      aria-label={title}
    >
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${seed}`} cx={`${cx}%`} cy={`${cy}%`} r="70%">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.65" />
            <stop offset="55%" stopColor="#542832" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#171719" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#glow-${seed})`} />
        <g transform={`translate(200 150) rotate(${rotation})`} opacity="0.32">
          <rect
            x="-120"
            y="-90"
            width="240"
            height="180"
            rx="24"
            fill="none"
            stroke="#E8DFDB"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="0" r="64" fill="none" stroke={accentHex} strokeWidth="2" />
          <polygon points="0,-48 42,26 -42,26" fill="none" stroke="#E8DFDB" strokeWidth="1.2" />
        </g>
        <path
          d="M0 245 Q120 205 230 238 T400 220 L400 300 L0 300 Z"
          fill="#171719"
          fillOpacity="0.72"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#171719]/90 via-transparent to-transparent p-4">
        <span className="font-display text-xs font-medium tracking-wide text-[#E8DFDB]/80">
          {subtitle || title}
        </span>
      </div>
    </div>
  );
}
