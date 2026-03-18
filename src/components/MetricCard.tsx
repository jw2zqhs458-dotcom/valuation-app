interface Props {
  label: string
  value: string
  sub?: string
  highlight?: boolean
}

export default function MetricCard({ label, value, sub, highlight }: Props) {
  return (
    <div className={`rounded-lg p-3 border ${highlight
      ? 'bg-brand-50 border-brand-100'
      : 'bg-gray-50 border-gray-100'}`}>
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-xl font-semibold ${highlight ? 'text-brand-800' : 'text-gray-900'}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  )
}
