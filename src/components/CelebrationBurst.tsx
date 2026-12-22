import { useEffect, useState } from 'react';

interface CelebrationBurstProps {
  triggerKey: string | number | null;
}

const SPARKS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx / 12) * Math.PI * 2;
  const dist = idx % 2 === 0 ? 58 : 42;
  return {
    id: idx,
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist - 14),
    rot: (idx * 43) % 360,
    delay: (idx % 3) * 28,
    accent: idx % 3 === 0,
  };
});

export function CelebrationBurst({ triggerKey }: CelebrationBurstProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!triggerKey) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 880);
    return () => window.clearTimeout(id);
  }, [triggerKey]);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative h-2 w-2">
        {SPARKS.map((s) => (
          <span
            key={s.id}
            className={`burst-spark ${s.accent ? 'burst-spark-accent' : 'burst-spark-primary'}`}
            style={
              {
                '--dx': `${s.dx}px`,
                '--dy': `${s.dy}px`,
                '--rot': `${s.rot}deg`,
                '--delay': `${s.delay}ms`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
