import { useState } from 'react'
import type { InteractivePieChartData } from '../types'

interface InteractivePieChartProps {
  chart: InteractivePieChartData
}

const center = 100
const radius = 82
const labelRadius = 54
const percentageFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

function percentage(value: number, total: number): string {
  return `${percentageFormat.format((value / total) * 100)}%`
}

function arcPath(startAngle: number, endAngle: number): string {
  const startRadians = (startAngle * Math.PI) / 180
  const endRadians = (endAngle * Math.PI) / 180
  const startX = center + radius * Math.cos(startRadians)
  const startY = center + radius * Math.sin(startRadians)
  const endX = center + radius * Math.cos(endRadians)
  const endY = center + radius * Math.sin(endRadians)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${center} ${center} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY} Z`
}

export function InteractivePieChart({ chart }: InteractivePieChartProps) {
  const [hoveredSegment, setHoveredSegment] = useState<number | null>(null)
  const [selectedSegment, setSelectedSegment] = useState<number | null>(null)
  const activeIndex = hoveredSegment ?? selectedSegment
  const active = activeIndex === null ? undefined : chart.segments[activeIndex]
  let currentAngle = -90
  const chartSegments = chart.segments.map((segment, index) => {
    const startAngle = currentAngle
    currentAngle += (segment.count / chart.responseCount) * 360
    return {
      ...segment,
      index,
      startAngle,
      endAngle: currentAngle,
      middleAngle: (startAngle + currentAngle) / 2,
    }
  })
  const nonZeroSegments = chartSegments.filter((segment) => segment.count > 0)
  const isFullCircle = nonZeroSegments.length === 1

  return (
    <section className="interactive-chart" aria-label={`Gráfico interativo: ${chart.question}`}>
      <header className="interactive-chart__header">
        <h3>{chart.question}</h3>
        <span>{chart.responseCount} respostas</span>
      </header>
      <div className="interactive-chart__layout">
        <svg
          className="interactive-chart__pie"
          viewBox="0 0 200 200"
          role="img"
          aria-label={`Gráfico circular com ${chart.responseCount} respostas`}
        >
          {isFullCircle ? (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill={nonZeroSegments[0].color}
              onPointerEnter={() => setHoveredSegment(nonZeroSegments[0].index)}
              onPointerLeave={() => setHoveredSegment(null)}
              onClick={() => setSelectedSegment(nonZeroSegments[0].index)}
            />
          ) : chartSegments.map((segment) => {
            if (segment.count === 0) return null
            const labelRadians = (segment.middleAngle * Math.PI) / 180
            return (
              <g
                key={segment.label}
                className="interactive-chart__slice"
                onPointerEnter={() => setHoveredSegment(segment.index)}
                onPointerLeave={() => setHoveredSegment(null)}
                onClick={() => setSelectedSegment(segment.index)}
              >
                <path
                  d={arcPath(segment.startAngle, segment.endAngle)}
                  fill={segment.color}
                  stroke="white"
                  strokeWidth="1.5"
                />
                <text
                  x={center + labelRadius * Math.cos(labelRadians)}
                  y={center + labelRadius * Math.sin(labelRadians)}
                  className="interactive-chart__slice-label"
                >
                  {percentage(segment.count, chart.responseCount)}
                </text>
              </g>
            )
          })}
          {isFullCircle && (
            <text x={center} y={center + 5} className="interactive-chart__slice-label">
              {percentage(nonZeroSegments[0].count, chart.responseCount)}
            </text>
          )}
        </svg>
        <div className="interactive-chart__legend" aria-label="Categorias de resposta">
          {chart.segments.map((segment, index) => (
            <button
              key={segment.label}
              type="button"
              className="interactive-chart__legend-item"
              aria-pressed={selectedSegment === index}
              onPointerEnter={() => setHoveredSegment(index)}
              onPointerLeave={() => setHoveredSegment(null)}
              onFocus={() => setHoveredSegment(index)}
              onBlur={() => setHoveredSegment(null)}
              onClick={() => setSelectedSegment((current) => current === index ? null : index)}
            >
              <span className="interactive-chart__swatch" style={{ backgroundColor: segment.color }} />
              <span className="interactive-chart__label">{segment.label}</span>
              <strong>{segment.count} · {percentage(segment.count, chart.responseCount)}</strong>
            </button>
          ))}
        </div>
      </div>
      <p className="interactive-chart__detail" role="status" aria-live="polite">
        {active
          ? `${active.label}: ${active.count} de ${chart.responseCount} respostas (${percentage(active.count, chart.responseCount)}).`
          : 'Selecione uma categoria ou passe o cursor sobre o gráfico para ver os detalhes.'}
      </p>
    </section>
  )
}
