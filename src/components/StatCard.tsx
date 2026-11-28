import type { LucideIcon } from 'lucide-react'

interface Props {
  title: string
  value: string | number
  icon: LucideIcon
  iconBg?: string
  iconColor?: string
  trend?: { value: string; positive: boolean }
  subtitle?: string
}

export default function StatCard({ title, value, icon: Icon, iconBg = 'bg-primary-50', iconColor = 'text-primary-600', trend, subtitle }: Props) {
  return (
    <div className="card flex items-start gap-4">
      <div className={`${iconBg} rounded-xl p-3 flex-shrink-0`}>
        <Icon className={`w-6 h-6 ${iconColor}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium truncate">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {trend && (
          <p className={`text-xs font-semibold mt-0.5 ${trend.positive ? 'text-green-600' : 'text-red-500'}`}>
            {trend.value} this month
          </p>
        )}
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
}
