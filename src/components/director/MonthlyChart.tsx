'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts'
import { cn } from '@/lib/utils'

// Color palette for charts
const CHART_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
  '#f97316', // orange
  '#6366f1', // indigo
]

// Estado colors
const ESTADO_COLORS: Record<string, string> = {
  PENDIENTE: '#f59e0b',    // amber
  APROBADA: '#3b82f6',     // blue
  RECHAZADA: '#ef4444',    // red
  ENTREGADO: '#8b5cf6',    // violet
  DEVUELTO: '#10b981',     // emerald
  CANCELADA: '#6b7280',    // gray
}

interface BaseChartProps {
  title: string
  description?: string
  className?: string
}

interface PieChartProps extends BaseChartProps {
  type: 'pie'
  data: Array<{
    name: string
    value: number
    fill?: string
  }>
}

interface BarChartProps extends BaseChartProps {
  type: 'bar'
  data: Array<{
    name: string
    value: number
    fill?: string
  }>
  showGrid?: boolean
}

interface HorizontalBarChartProps extends BaseChartProps {
  type: 'horizontal-bar'
  data: Array<{
    name: string
    value: number
    fill?: string
  }>
  showGrid?: boolean
}

type MonthlyChartProps = PieChartProps | BarChartProps | HorizontalBarChartProps

export function MonthlyChart(props: MonthlyChartProps) {
  const { title, description, className, type, data } = props

  // Generate chart config based on data
  const chartConfig: ChartConfig = data.reduce((acc, item, index) => {
    acc[item.name] = {
      label: item.name,
      color: item.fill || CHART_COLORS[index % CHART_COLORS.length],
    }
    return acc
  }, {} as ChartConfig)

  // Apply default colors if not provided
  const coloredData = data.map((item, index) => ({
    ...item,
    fill: item.fill || CHART_COLORS[index % CHART_COLORS.length],
  }))

  const renderPieChart = () => (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <PieChart>
        <ChartTooltip
          content={<ChartTooltipContent />}
        />
        <Pie
          data={coloredData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          dataKey="value"
          nameKey="name"
          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
          labelLine={false}
        >
          {coloredData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="name" />} />
      </PieChart>
    </ChartContainer>
  )

  const renderBarChart = () => {
    const barProps = props as BarChartProps
    return (
      <ChartContainer config={chartConfig} className="h-[300px] w-full">
        <BarChart data={coloredData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          {barProps.showGrid !== false && (
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          )}
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            angle={-45}
            textAnchor="end"
            interval={0}
            className="text-xs"
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            className="text-xs"
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="value"
            radius={[4, 4, 0, 0]}
            fill={CHART_COLORS[0]}
          >
            {coloredData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    )
  }

  const renderHorizontalBarChart = () => {
    const barProps = props as HorizontalBarChartProps
    return (
      <ChartContainer config={chartConfig} className="h-[350px] w-full">
        <BarChart
          layout="vertical"
          data={coloredData}
          margin={{ top: 20, right: 30, left: 80, bottom: 20 }}
        >
          {barProps.showGrid !== false && (
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={true} vertical={false} />
          )}
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            className="text-xs"
          />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            className="text-xs"
            width={70}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="value"
            radius={[0, 4, 4, 0]}
          >
            {coloredData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    )
  }

  return (
    <Card className={cn('shadow-md', className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {type === 'pie' && renderPieChart()}
        {type === 'bar' && renderBarChart()}
        {type === 'horizontal-bar' && renderHorizontalBarChart()}
      </CardContent>
    </Card>
  )
}

// Export colors for use in other components
export { CHART_COLORS, ESTADO_COLORS }
