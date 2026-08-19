interface Point {
  label: string
  value: number
  hint?: string
}

interface LineChartProps {
  points: Point[]
  color?: string
  max?: number
  suffix?: string
}

export function LineChart({ points, color = 'var(--accent)', max, suffix = '' }: LineChartProps) {
  const width = 680
  const height = 236
  const padding = { top: 18, right: 18, bottom: 38, left: 42 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const maxValue = Math.max(1, Math.ceil(max ?? Math.max(...points.map((point) => point.value), 1)))
  const tickStep = maxValue <= 10 ? 1 : Math.ceil(maxValue / 6)
  const ticks = Array.from({ length: Math.floor(maxValue / tickStep) + 1 }, (_, index) => index * tickStep)
  if (ticks.at(-1) !== maxValue) ticks.push(maxValue)
  const coordinates = points.map((point, index) => ({
    ...point,
    x: padding.left + (index / Math.max(points.length - 1, 1)) * chartWidth,
    y: padding.top + chartHeight - (point.value / Math.max(maxValue, 1)) * chartHeight,
  }))
  const path = coordinates.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  const area = `${path} L ${coordinates.at(-1)?.x ?? 0} ${padding.top + chartHeight} L ${coordinates[0]?.x ?? 0} ${padding.top + chartHeight} Z`
  const gradientId = `chart-gradient-${color.replace(/[^a-z0-9]/gi, '')}`

  return (
    <div className="line-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily progress chart">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".2" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={padding.left} x2={width - padding.right} y1={padding.top + chartHeight - tick / maxValue * chartHeight} y2={padding.top + chartHeight - tick / maxValue * chartHeight} className="chart-grid" />
            <text x={padding.left - 10} y={padding.top + chartHeight - tick / maxValue * chartHeight + 3.5} textAnchor="end" className="chart-y-label">{tick}</text>
          </g>
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {coordinates.map((point) => (
          <g key={`${point.hint}-${point.x}`} className="chart-point">
            <circle cx={point.x} cy={point.y} r="10" fill="transparent"><title>{`${point.hint ?? point.label}: ${point.value}${suffix}`}</title></circle>
            <circle cx={point.x} cy={point.y} r={points.length > 14 ? 2.8 : 4} fill="var(--surface)" stroke={color} strokeWidth="2.5" />
            {point.label && <text x={point.x} y={height - 12} textAnchor="middle" className="chart-label">{point.label}</text>}
          </g>
        ))}
      </svg>
    </div>
  )
}
