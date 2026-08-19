interface ProgressRingProps {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: React.ReactNode
}

export function ProgressRing({ value, size = 72, stroke = 7, color = 'var(--accent)', children }: ProgressRingProps) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const progress = Math.max(0, Math.min(value, 100))

  return (
    <div className="progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className="progress-ring__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
        <circle
          className="progress-ring__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (progress / 100) * circumference}
        />
      </svg>
      <div className="progress-ring__content">{children ?? `${Math.round(progress)}%`}</div>
    </div>
  )
}
