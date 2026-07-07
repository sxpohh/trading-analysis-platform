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
        textColor: '#b3b3b3',
      },
      grid: {
        vertLines: { color: 'rgba(77, 77, 77, 0.35)' },
        horzLines: { color: 'rgba(77, 77, 77, 0.35)' },
      },
      rightPriceScale: { borderColor: '#4d4d4d' },
      timeScale: { borderColor: '#4d4d4d' },
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#ffffff',
      downColor: '#f3727f',
      borderVisible: false,
      wickUpColor: '#ffffff',
      wickDownColor: '#f3727f',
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
          color: '#ffffff',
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
          color: '#ffffff',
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
          color: '#f3727f',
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
