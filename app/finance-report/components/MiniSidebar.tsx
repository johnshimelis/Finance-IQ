import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { 
  Type,
  BarChart3,
  Table,
  Calculator,
  Columns,
  Target,
  Folder
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface MiniSidebarProps {
  onCategorySelect: (category: string) => void
  isMainSidebarOpen: boolean
  selectedCategory?: string
}

const sidebarCategories = [
  {
    key: 'content',
    label: 'Content',
    icon: Type,
    color: 'text-blue-600 hover:bg-blue-50',
    description: 'Text, banners, summaries'
  },
  {
    key: 'metrics',
    label: 'Financial Metrics',
    icon: Calculator,
    color: 'text-green-600 hover:bg-green-50',
    description: 'KPIs and financial ratios'
  },
  {
    key: 'tables',
    label: 'Financial Tables',
    icon: Table,
    color: 'text-purple-600 hover:bg-purple-50',
    description: 'Income, balance, cash flow'
  },
  {
    key: 'charts',
    label: 'Charts & Visuals',
    icon: BarChart3,
    color: 'text-orange-600 hover:bg-orange-50',
    description: 'Graphs and visualizations'
  },
  {
    key: 'gl-accounts',
    label: 'GL Accounts',
    icon: Folder,
    color: 'text-amber-600 hover:bg-amber-50',
    description: 'GL account charts and comparisons'
  },
  {
    key: 'kpis',
    label: 'KPIs',
    icon: Target,
    color: 'text-emerald-600 hover:bg-emerald-50',
    description: 'KPI charts and tables'
  },
  {
    key: 'layout',
    label: 'Layout',
    icon: Columns,
    color: 'text-indigo-600 hover:bg-indigo-50',
    description: 'Columns, media, page breaks'
  }
]

export default function MiniSidebar({ 
  onCategorySelect, 
  isMainSidebarOpen, 
  selectedCategory 
}: MiniSidebarProps) {
  return (
    <div className="w-16 bg-gray-50 border-r border-gray-200 h-full transition-all duration-300">
      <div className="flex flex-col h-full">


        {/* Category icons */}
        <div className="flex-1 p-2 space-y-1">
          <TooltipProvider>
            {sidebarCategories.map((category) => {
              const IconComponent = category.icon
              const isSelected = selectedCategory === category.key
              
              return (
                <Tooltip key={category.key}>
                  
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onCategorySelect(category.key)}
                      className={cn(
                        "w-12 h-10 p-0 rounded-md border border-transparent transition-all duration-200",
                        isSelected 
                          ? "bg-white border-gray-200 shadow-sm" 
                          : "text-gray-500 hover:text-gray-700 hover:bg-white hover:border-gray-200"
                      )}
                    >
                      <IconComponent className={cn(
                        "h-7 w-7",
                        isSelected ? category.color.split(' ')[0] : ""
                      )} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="ml-2">
                    <div>
                      <div className="font-medium text-sm">{category.label}</div>
                      <div className="text-xs text-gray-500 mt-1 max-w-32 leading-tight">{category.description}</div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </TooltipProvider>
        </div>

        {/* Footer indicator */}
        <div className="p-3 border-t border-gray-200">
          <div className="w-10 h-2 bg-gray-200 rounded-full flex items-center justify-center">
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  )
} 