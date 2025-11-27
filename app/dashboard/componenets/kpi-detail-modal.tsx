"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp, X, ArrowDown } from "lucide-react"
import { motion } from "framer-motion"

// Define KPI interface to match the one in kpi-dashboard.tsx
interface KPI {
  name: string;
  result: string;
  status: string;
  direction: string;
  percentile: number | null;
  alert?: boolean;
}

interface KpiDetailModalProps {
  isOpen: boolean
  onClose: () => void
  kpi: KPI | null
}

export function KpiDetailModal({ isOpen, onClose, kpi }: KpiDetailModalProps) {
  const [chartData, setChartData] = useState<number[]>([])
  const [isAnimating, setIsAnimating] = useState(false)
  const modalRef = useRef<HTMLDivElement>(null)

  // Generate random chart data based on the KPI
  useEffect(() => {
    if (isOpen && kpi) {
      // Base value from the KPI result (extract numeric value)
      let baseValue = 0
      if (kpi.name === "Accounts Receivable Days*") {
        baseValue = 72
      } else if (typeof kpi.result === "string") {
        const match = kpi.result.match(/\d+(\.\d+)?/)
        if (match) {
          baseValue = Number.parseFloat(match[0])
        }
      }

      // Generate 12 months of data with some variation
      const newData = Array.from({ length: 12 }, (_, i) => {
        // More variation for the middle months
        const variation = i > 2 && i < 9 ? 20 : 10
        return Math.max(10, baseValue + Math.floor(Math.random() * variation) - variation / 2)
      })

      // Ensure the last value matches the current KPI value
      if (kpi.name === "Accounts Receivable Days*") {
        newData[newData.length - 1] = 72
      }

      // Animate the chart
      setChartData([])
      setIsAnimating(true)

      // Delay to allow modal to open before animation
      setTimeout(() => {
        setChartData(newData)
      }, 300)
    }
  }, [isOpen, kpi])

  // Handle click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen, onClose])

  if (!isOpen || !kpi) return null

  // Format the description based on KPI type
  const getDescription = () => {
    if (kpi.name === "Accounts Receivable Days*") {
      return "A measure of how long it takes for the business to collect the amounts due from customers. A lower number indicates that it takes the business fewer days to collect its accounts receivable. A shorter time to collect debtors has a positive impact on Cash Flow. A higher number indicates that it takes longer to collect its accounts receivable. For this period, accounts receivable days are above the maximum target of 45 days."
    }

    return `A key performance indicator measuring ${kpi.name.toLowerCase()}. This metric helps track business performance and identify areas for improvement.`
  }

  // Get months for the chart
  const getMonths = () => {
    const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"]
    const years = ["2024", "2024", "2024", "2024", "2024", "2024", "2024", "2024", "2024", "2025", "2025", "2025"]
    return { months, years }
  }

  // Calculate max value for chart scaling
  const maxValue = Math.max(...chartData, 100) * 1.1
  const { months, years } = getMonths()

  // Determine if this is a critical KPI
  const isCritical = kpi.name === "Accounts Receivable Days*" || kpi.name === "Cash on Hand"

  // Calculate change values
  const priorMonthChange = kpi.name === "Accounts Receivable Days*" ? 2 : Math.floor(Math.random() * 5) + 1
  const mar24Change = kpi.name === "Accounts Receivable Days*" ? 11 : Math.floor(Math.random() * 15) + 5
  
  // Parse numeric value from the result string
  const parseNumericValue = (value: string) => {
    const match = value.match(/\d+(\.\d+)?/)
    return match ? Number.parseFloat(match[0]) : 0
  }
  
  
  const rollingAvg = kpi.name === "Accounts Receivable Days*" 
    ? 77 
    : Math.floor(parseNumericValue(kpi.result) * 1.1)

  // Format the alert message
  const getAlertMessage = () => {
    if (kpi.name === "Accounts Receivable Days*") {
      return "Alert: Accounts Receivable days have exceeded the alert level of 50 days. An immediate review of strategies to improve cash management by reducing receivable days is required. Such actions may include a review of customer payment terms."
    } else if (kpi.alert) {
      return `Alert: ${kpi.name} has exceeded the acceptable threshold. Immediate attention is required to address this issue.`
    }
    return null
  }

  const alertMessage = getAlertMessage()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div
        ref={modalRef}
        className="relative mx-4 max-h-[90vh] w-full max-w-4xl overflow-auto rounded-lg bg-card shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center">
            <div className={`flex h-8 w-8 items-center justify-center rounded ${kpi.status === "positive" ? "bg-green-50 dark:bg-green-900/200" : "bg-red-50 dark:bg-red-900/200"} text-white`}>
              <X className="h-5 w-5" />
            </div>
            <h2 className="ml-3 text-xl font-medium text-foreground">{kpi.name}</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-accent">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-3">
          {/* Left column - Description and Chart */}
          <div className="col-span-2 p-4">
            <p className="mb-4 text-sm text-muted-foreground">{getDescription()}</p>

            {/* Formula */}
            {kpi.name === "Accounts Receivable Days*" && (
              <div className="mb-4 text-xs text-muted-foreground">
                Accounts Receivable Days = Accounts Receivable × Month starting March 2025 Length ÷ Revenue
                <button className="ml-2 text-primary underline">expand</button>
              </div>
            )}

            {/* Chart */}
            <div className="mt-4 h-64 w-full">
              <div className="relative h-full w-full">
                {/* Y-axis labels */}
                <div className="absolute left-0 top-0 flex h-full flex-col justify-between text-xs text-muted-foreground">
                  {[maxValue, maxValue * 0.8, maxValue * 0.6, maxValue * 0.4, maxValue * 0.2, 0].map((value, i) => (
                    <div key={i} className="flex items-center">
                      <span>
                        {Math.round(value)} {kpi.name.includes("days") ? "days" : ""}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Chart area */}
                <div className="ml-12 h-full">
                  {/* Horizontal grid lines */}
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="absolute border-t border-dashed border-border"
                      style={{
                        top: `${i * 20}%`,
                        left: "0",
                        right: "0",
                        borderColor: i === 3 && kpi.name === "Accounts Receivable Days*" ? "#f87171" : "#e5e7eb",
                      }}
                    />
                  ))}

                  {/* Chart line */}
                  <svg
                    className="h-full w-full"
                    viewBox={`0 0 ${chartData.length * 50} 100`}
                    preserveAspectRatio="none"
                  >
                    {/* Line */}
                    {chartData.length > 0 && (
                      <motion.path
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 1.5, ease: "easeInOut" }}
                        d={`M ${chartData.map((value, i) => `${i * 50} ${100 - (value / maxValue) * 100}`).join(" L ")}`}
                        fill="none"
                        stroke="#9333ea"
                        strokeWidth="2"
                      />
                    )}

                    {/* Data points */}
                    {chartData.map((value, i) => (
                      <motion.circle
                        key={i}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5 + i * 0.05, duration: 0.3 }}
                        cx={i * 50}
                        cy={100 - (value / maxValue) * 100}
                        r="3"
                        fill="#9333ea"
                      />
                    ))}
                  </svg>

                  {/* X-axis labels */}
                  <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    {chartData.map((_, i) => (
                      <div key={i} className="flex flex-col items-center">
                        <span>{months[i]}</span>
                        <span>{years[i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right column - Stats */}
          <div className="border-l border-border p-4">
            <div className="space-y-6">
              {/* Current value */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">CURRENT VALUE</h3>
                <div className="flex items-center mt-2">
                  {/* Fixed width icon container */}
                  <div className="w-[60px] flex justify-center">
                    <div 
                      className={`flex items-center justify-center w-7 h-7 rounded-full ${kpi.status === "positive" ? "bg-[#0074C7]/10" : "bg-red-100"}`}
                    >
                      {kpi.direction === "up" ? (
                        <ArrowUp className={`h-3 w-3 ${kpi.status === "positive" ? "text-[#0074C7]" : "text-red-600 dark:text-red-400"}`} />
                      ) : (
                        <ArrowDown className={`h-3 w-3 ${kpi.status === "positive" ? "text-[#0074C7]" : "text-red-600 dark:text-red-400"}`} />
                      )}
                    </div>
                  </div>
                  <span className="text-2xl font-bold text-foreground">{kpi.result}</span>
                </div>
              </div>

              {/* Change from prior month */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">CHANGE FROM PRIOR MONTH</h3>
                <div className="flex items-center mt-2">
                  {/* Fixed width icon container */}
                  <div className="w-[60px] flex justify-center">
                    <div className={`flex items-center justify-center w-7 h-7 rounded-full ${priorMonthChange > 0 ? "bg-green-100 dark:bg-green-900/20" : "bg-red-100 dark:bg-red-900/20"}`}>
                      {priorMonthChange > 0 ? (
                        <ArrowUp className={`h-3 w-3 ${priorMonthChange > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`} />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                  </div>
                  <span className={`text-lg font-medium ${priorMonthChange > 0 ? "text-green-500" : "text-red-500"}`}>
                    {Math.abs(priorMonthChange)} {kpi.name.includes("days") ? "days" : "%"}
                  </span>
                </div>
              </div>

              {/* Change from Mar 24 */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">CHANGE FROM MAR 24</h3>
                <div className="flex items-center mt-2">
                  {/* Fixed width icon container */}
                  <div className="w-[60px] flex justify-center">
                    <div className={`flex items-center justify-center w-7 h-7 rounded-full ${mar24Change > 0 ? "bg-green-100 dark:bg-green-900/20" : "bg-red-100 dark:bg-red-900/20"}`}>
                      {mar24Change > 0 ? (
                        <ArrowUp className={`h-3 w-3 ${mar24Change > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`} />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                  </div>
                  <span className={`text-lg font-medium ${mar24Change > 0 ? "text-green-500" : "text-red-500"}`}>
                    {Math.abs(mar24Change)} {kpi.name.includes("days") ? "days" : "%"}
                  </span>
                </div>
              </div>   

              {/* Rolling average */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">ROLLING AVG (12 MONTH STARTING APR 24)</h3>
                <div className="flex items-center mt-2">
                  {/* Fixed width placeholder for alignment */}
                  <div className="w-[60px]"></div>
                  <p className="text-lg font-medium text-foreground">
                    {rollingAvg} {kpi.name.includes("days") ? "days" : ""}
                  </p>
                </div>
              </div>

              {/* KPI importance */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">KPI IMPORTANCE</h3>
                <div className="flex items-center mt-2">
                  {/* Fixed width placeholder for alignment */}
                  <div className="w-[60px]"></div>
                  <p className="text-lg font-bold text-red-600 dark:text-red-400">
                    {isCritical ? "CRITICAL" : "IMPORTANT"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alert message */}
        {alertMessage && <div className="bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-600 dark:text-red-400">{alertMessage}</div>}
      </div>
    </div>
  )
}
