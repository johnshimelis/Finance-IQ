import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";

export default function DashboardVisuals() {
  return (
    <div className="relative w-full h-[500px] md:h-[600px]">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 right-0 w-64 h-64">
          <div className="grid grid-cols-8 gap-2">
            {Array.from({ length: 64 }).map((_, i) => (
              <div
                key={i}
                className="w-2 h-2 bg-fathom-teal rounded-full"
              ></div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue Mix Chart */}
      <Card className="absolute bg-white top-0 right-0 w-[220px] md:w-[280px] p-4 shadow-lg">
        <h3 className="text-sm font-medium mb-3">Revenue Mix</h3>
        <div className="aspect-square relative">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="#ddd"
              strokeWidth="20"
              strokeDasharray="251.2"
              strokeDashoffset="0"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="#4ECDC4"
              strokeWidth="20"
              strokeDasharray="251.2"
              strokeDashoffset="188.4"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="#4CAF50"
              strokeWidth="20"
              strokeDasharray="251.2"
              strokeDashoffset="125.6"
              transform="rotate(100 50 50)"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="#673AB7"
              strokeWidth="20"
              strokeDasharray="251.2"
              strokeDashoffset="226.08"
              transform="rotate(180 50 50)"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="#FFC107"
              strokeWidth="20"
              strokeDasharray="251.2"
              strokeDashoffset="243.664"
              transform="rotate(215 50 50)"
            />
          </svg>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#4ECDC4] mr-1"></div>
            <span>Product A</span>
          </div>
          <div className="text-right">47.5%</div>

          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#4CAF50] mr-1"></div>
            <span>Product B</span>
          </div>
          <div className="text-right">30.5%</div>

          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#673AB7] mr-1"></div>
            <span>Product C</span>
          </div>
          <div className="text-right">14%</div>

          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#FFC107] mr-1"></div>
            <span>Other</span>
          </div>
          <div className="text-right">8%</div>
        </div>
      </Card>

      {/* Cash Flow Forecast */}
      <Card className="absolute bg-white bottom-0 left-0 w-[220px] md:w-[280px] p-4 shadow-lg">
        <h3 className="text-sm font-medium mb-3">Cash Flow Forecast</h3>
        <div
          className="h-\
        
        [150px] relative"
        >
          <svg viewBox="0 0 100 50" className="w-full h-full">
            <polyline
              points="0,35 10,30 20,32 30,25 40,28 50,20 60,15 70,18 80,15 90,17 100,15"
              fill="none"
              stroke="#673AB7"
              strokeWidth="2"
            />
            <polyline
              points="0,40 10,38 20,39 30,36 40,38 50,35 60,33 70,34 80,32 90,33 100,31"
              fill="none"
              stroke="#FFC107"
              strokeWidth="2"
            />
          </svg>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#673AB7] mr-1"></div>
            <span>Best Case</span>
          </div>

          <div className="flex items-center">
            <div className="w-3 h-3 bg-[#FFC107] mr-1"></div>
            <span>Worst Case</span>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <div className="h-2 bg-secondary rounded"></div>
          <div className="h-2 bg-secondary rounded"></div>
          <div className="h-2 bg-secondary rounded"></div>
        </div>
      </Card>

      {/* Growth by Division */}
      <Card className="absolute bg-white bottom-0 right-0 w-[220px] md:w-[280px] p-4 shadow-lg">
        <h3 className="text-sm font-medium mb-3">Growth by Division</h3>
        <div className="h-[180px] relative">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <rect x="10" y="90" width="80" height="10" fill="#4ECDC4" />
            <rect
              x="10"
              y="70"
              width="80"
              height="20"
              fill="#4ECDC4"
              opacity="0.8"
            />
            <rect
              x="10"
              y="40"
              width="80"
              height="30"
              fill="#4ECDC4"
              opacity="0.6"
            />
            <rect
              x="10"
              y="0"
              width="80"
              height="40"
              fill="#4ECDC4"
              opacity="0.4"
            />

            <rect x="10" y="90" width="80" height="2" fill="#2196F3" />
            <rect x="10" y="70" width="80" height="4" fill="#2196F3" />
            <rect x="10" y="40" width="80" height="6" fill="#2196F3" />
            <rect x="10" y="0" width="80" height="8" fill="#2196F3" />
          </svg>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1 text-[10px]">
          <div>Oct '22</div>
          <div>Jan '23</div>
          <div>Apr '23</div>
          <div>Jul '23</div>
        </div>
      </Card>

      {/* KPIs */}
      <Card className="absolute bg-white top-[250px] left-[50px] w-[180px] p-4 shadow-lg">
        <div className="flex items-center">
          <div className="w-8 h-8 rounded-md bg-green-100 flex items-center justify-center mr-3">
            <Check className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <h3 className="text-base font-medium">15 KPIs</h3>
            <p className="text-xs text-muted-foreground">on target</p>
          </div>
        </div>
      </Card>

      {/* Top 10 Expenses */}
      <Card className="absolute bg-white top-[350px] right-[50px] w-[220px] p-4 shadow-lg">
        <h3 className="text-sm font-medium mb-3">Top 10 Expenses</h3>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between bg-muted p-1">
            <span>Salaries & Wages</span>
            <span className="font-medium">$93,118</span>
          </div>
          <div className="flex justify-between bg-muted p-1">
            <span>Shipping Fees</span>
            <span className="font-medium">$64,531</span>
          </div>
          <div className="flex justify-between bg-muted p-1">
            <span>Rent</span>
            <span className="font-medium">$45,681</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
