interface ProgressRingProps {
  streak: number;
  maxStreak?: number;
}

export function ProgressRing({ streak, maxStreak = 30 }: ProgressRingProps) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(streak / maxStreak, 1);
  const strokeDashoffset = circumference - (progress * circumference);

  return (
    <div className="relative w-16 h-16">
      <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 64 64">
        <circle 
          cx="32" 
          cy="32" 
          r={radius} 
          fill="none" 
          stroke="var(--muted)" 
          strokeWidth="6"
        />
        <circle 
          cx="32" 
          cy="32" 
          r={radius} 
          fill="none" 
          stroke="var(--primary)" 
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold text-primary">{streak}</span>
      </div>
    </div>
  );
}
