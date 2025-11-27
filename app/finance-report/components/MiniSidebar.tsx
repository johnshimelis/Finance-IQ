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
    color: 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:bg-blue-900/20',
    description: 'Text, banners, summaries'
  },
  {
    key: 'metrics',
    label: 'Financial Metrics',
    icon: Calculator,
    color: 'text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20',
    description: 'KPIs and financial ratios'
  },
  {
    key: 'tables',
    label: 'Financial Tables',
    icon: Table,
    color: 'text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20',
    description: 'Income, balance, cash flow'
  },
  {
    key: 'charts',
    label: 'Charts & Visuals',
    icon: BarChart3,
    color: 'text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20',
    description: 'Graphs and visualizations'
  },
  {
    key: 'gl-accounts',
    label: 'GL Accounts',
    icon: Folder,
    color: 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20',
    description: 'GL account charts and comparisons'
  },
  {
    key: 'kpis',
    label: 'KPIs',
    icon: Target,
    color: 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20',
    description: 'KPI charts and tables'
  },
  {
    key: 'layout',
    label: 'Layout',
    icon: Columns,
    color: 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20',
    description: 'Columns, media, page breaks'
  }
]

export default function MiniSidebar({ 
  onCategorySelect, 
  isMainSidebarOpen, 
  selectedCategory 
}: MiniSidebarProps) {
  return (
    <div className="w-16 bg-card dark:bg-card border-r border-border dark:border-border h-full transition-all duration-300">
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
                          ? "bg-background dark:bg-background border-border dark:border-border shadow-sm" 
                          : "hover:bg-muted dark:hover:bg-muted"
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
                      <div className="text-xs text-muted-foreground mt-1 max-w-32 leading-tight">{category.description}</div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </TooltipProvider>
        </div>

        {/* Footer indicator */}
        <div className="p-3 border-t border-border">
          <div className="w-10 h-2 bg-secondary rounded-full flex items-center justify-center">
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  )
} 