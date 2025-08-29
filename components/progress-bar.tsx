interface ProgressBarProps {
  value: number
  color: string
}

export function ProgressBar({ value, color }: ProgressBarProps) {
  return (
    <div className="h-2 w-16 rounded-full bg-gray-100">
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${value}%` }}></div>
    </div>
  )
}
