import { useEffect, useRef } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
} from 'lightweight-charts'
import type { MarketCandle } from '../types/api'

type CandlestickChartProps = {
  candles: MarketCandle[]
  markerDate?: string | null
  targetPrice?: number | null
  stopLoss?: number | null
  height?: number
}

export function CandlestickChart({
  candles,
  markerDate,
  targetPrice,
  stopLoss,
  height = 300,
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const priceLinesRef = useRef<IPriceLine[]>([])

  useEffect(() => {
    if (!containerRef.current || candles.length === 0) return

    const chart = createChart(containerRef.current, {
      height,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: 'rgba(30, 41, 54, 0.8)' },
        horzLines: { color: 'rgba(30, 41, 54, 0.8)' },
      },
      rightPriceScale: { borderColor: '#1e2936' },
      timeScale: { borderColor: '#1e2936' },
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    })

    series.setData(
      candles.map((c) => ({
        time: c.time as `${number}-${number}-${number}`,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      })),
    )

    if (markerDate && candles.some((c) => c.time === markerDate)) {
      createSeriesMarkers(series, [
        {
          time: markerDate as `${number}-${number}-${number}`,
          position: 'aboveBar',
          color: '#22c55e',
          shape: 'circle',
          text: '分析日',
        },
      ])
    }

    chart.timeScale().fitContent()

    chartRef.current = chart
    seriesRef.current = series
    priceLinesRef.current = []

    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth })
      }
    })
    ro.observe(containerRef.current)
    chart.applyOptions({ width: containerRef.current.clientWidth })

    return () => {
      ro.disconnect()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      priceLinesRef.current = []
    }
  }, [candles, markerDate, height])

  useEffect(() => {
    const series = seriesRef.current
    if (!series) return

    for (const line of priceLinesRef.current) {
      series.removePriceLine(line)
    }
    priceLinesRef.current = []

    if (typeof targetPrice === 'number') {
      priceLinesRef.current.push(
        series.createPriceLine({
          price: targetPrice,
          color: '#22c55e',
          lineWidth: 1,
          lineStyle: 2,
          axisLabelVisible: true,
          title: '目标',
        }),
      )
    }
    if (typeof stopLoss === 'number') {
      priceLinesRef.current.push(
        series.createPriceLine({
          price: stopLoss,
          color: '#ef4444',
          lineWidth: 1,
          lineStyle: 2,
          axisLabelVisible: true,
          title: '止损',
        }),
      )
    }
  }, [targetPrice, stopLoss, candles])

  if (candles.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">暂无 K 线数据</p>
  }

  return <div ref={containerRef} className="candle-chart" style={{ height }} />
}
