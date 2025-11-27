// import React, { useState, useEffect } from "react";
// import { createPortal } from "react-dom";
// import { GLAccountChartBlock } from "../../types/blocks";
// import { Button } from "@/components/ui/button";
// import {
//   Trash2,
//   GripVertical,
//   Edit,
//   X,
//   TrendingUp,
//   BarChart3,
//   AreaChart,
//   Folder,
//   DollarSign,
//   Plus,
//   ChevronDown,
//   ChevronRight,
//   ArrowLeft,
//   Search,
//   Loader2,
//   AlertCircle,
// } from "lucide-react";
// import GLAccountChartSection from "../sections/GLAccountChartSection";
// import { type SelectedPeriod } from "../../utils/financialDataService";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import {
//   Popover,
//   PopoverContent,
//   PopoverTrigger,
// } from "@/components/ui/popover";
// import { format } from "date-fns";
// import { useFinanceData } from "../../contexts/FinanceDataContext";
// import { getParentAccountOptions } from "../../utils/glAccountDataExtraction";
// import {
//   Collapsible,
//   CollapsibleContent,
//   CollapsibleTrigger,
// } from "@/components/ui/collapsible";
// import { ScrollArea } from "@/components/ui/scroll-area";
// import {
//   calculateChartData,
//   classificationRules,
//   sectionMap,
// } from "../../utils/glAccountCalculations";

// interface GLAccountChartBlockComponentProps {
//   block: GLAccountChartBlock;
//   onUpdate: (block: GLAccountChartBlock) => void;
//   onDelete: (blockId: string) => void;
//   isSelected?: boolean;
//   onSelect?: () => void;
//   onDragStart?: (e: React.DragEvent) => void;
//   onDragOver?: (e: React.DragEvent) => void;
//   onDragEnter?: (e: React.DragEvent) => void;
//   onDragLeave?: (e: React.DragEvent) => void;
//   onDrop?: (e: React.DragEvent) => void;
//   isDragging?: boolean;
//   isDropTarget?: boolean;
//   isInColumn?: boolean;
//   reportData: any;
//   onContentChange: (field: string, value: string) => void;
//   financialData: any;
//   selectedPeriod: SelectedPeriod;
//   isEditSidebarOpen: boolean;
//   onEditSidebarChange: (isOpen: boolean) => void;
//   loggedIn?: boolean;
// }

// // GL Account Group Configuration
// interface GLAccountGroup {
//   id: string;
//   label: string;
//   category: "incomeStatement" | "balanceSheet" | "chartOfAccounts";
//   enabled: boolean;
//   chartType: "line" | "bar" | "area";
//   color: string;
// }

// // Preview data state interface
// interface PreviewDataState {
//   title: string;
//   description: string;
//   showLegend: boolean;
//   showGrid: boolean;
//   dateRange: {
//     startMonth: string;
//     endMonth: string;
//   };
//   frequency: string;
//   groups: GLAccountGroup[];
// }

// // Available chart colors
// const chartColors = [
//   { value: "#3b82f6", label: "Blue", color: "#3b82f6" },
//   { value: "#10b981", label: "Green", color: "#10b981" },
//   { value: "#f59e0b", label: "Amber", color: "#f59e0b" },
//   { value: "#ef4444", label: "Red", color: "#ef4444" },
//   { value: "#8b5cf6", label: "Purple", color: "#8b5cf6" },
//   { value: "#06b6d4", label: "Cyan", color: "#06b6d4" },
//   { value: "#f97316", label: "Orange", color: "#f97316" },
//   { value: "#ec4899", label: "Pink", color: "#ec4899" },
//   { value: "#84cc16", label: "Lime", color: "#84cc16" },
//   { value: "#6366f1", label: "Indigo", color: "#6366f1" },
// ];

// // Chart type options
// const chartTypeOptions = [
//   { value: "line", label: "Line", icon: TrendingUp },
//   { value: "bar", label: "Bar", icon: BarChart3 },
//   { value: "area", label: "Area", icon: AreaChart },
// ];

// // Chart type options and colors are defined above

// export default function GLAccountChartBlockComponent({
//   block,
//   onUpdate,
//   onDelete,
//   isSelected = false,
//   onSelect,
//   onDragStart,
//   onDragOver,
//   onDragEnter,
//   onDragLeave,
//   onDrop,
//   isDragging = false,
//   isDropTarget = false,
//   isInColumn = false,
//   reportData,
//   onContentChange,
//   financialData,
//   selectedPeriod,
//   isEditSidebarOpen,
//   onEditSidebarChange,
//   loggedIn = true,
// }: GLAccountChartBlockComponentProps) {
// <<<<<<< Feat/dashboard-tab-ui
//   try {
//     const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false);
//     const [isAddMetricsOpen, setIsAddMetricsOpen] = useState(false);
//     const [isMetricsSectionExpanded, setIsMetricsSectionExpanded] =
//       useState(false);
//     const [showMetricsView, setShowMetricsView] = useState(false);

//     // Get financial data context
//     const {
//       financialData: contextFinancialData,
//       accountsData,
//       loadingFinancialData,
//       loadingAccountsData,
//     } = useFinanceData();

//     // Check if data is loading
//     const isLoading = loadingFinancialData || loadingAccountsData;
// =======
//   const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false)
//   const [isAddMetricsOpen, setIsAddMetricsOpen] = useState(false)
//   const [isMetricsSectionExpanded, setIsMetricsSectionExpanded] = useState(false)
//   const [showMetricsView, setShowMetricsView] = useState(false)
  
//   // Get financial data context
//   const { financialData: contextFinancialData, accountsData, loadingFinancialData, loadingAccountsData } = useFinanceData()

//   // Check if data is loading
//   const isLoading = loadingFinancialData || loadingAccountsData

//   // Get dynamic GL account groups based on actual accounts data
//   const getGLAccountGroups = () => {
//     try {
//       return {
//         incomeStatement: [
//           { id: 'revenue', label: 'Revenue', description: 'Total revenue', codes: sectionMap.REVENUE },
//           { id: 'cogs', label: 'Cost of Goods Sold', description: 'Direct costs', codes: sectionMap.COGS },
//           { id: 'grossProfit', label: 'Gross Profit', description: 'Revenue minus COGS', isCalculated: true },
//           { id: 'opex', label: 'Operating Expenses', description: 'Operating costs', codes: sectionMap.OPEX },
//           { id: 'operatingIncome', label: 'Operating Income', description: 'Gross profit minus OPEX', isCalculated: true },
//           { id: 'otherIncome', label: 'Other Income', description: 'Non-operating income', codes: sectionMap.OTHER_INCOME },
//           { id: 'otherExpenses', label: 'Other Expenses', description: 'Non-operating expenses', codes: sectionMap.OTHER_EXPENSES },
//           { id: 'incomeBeforeTax', label: 'Income Before Tax', description: 'Operating income plus other items', isCalculated: true },
//           { id: 'tax', label: 'Tax Expenses', description: 'Income taxes', codes: sectionMap.TAX },
//           { id: 'netIncome', label: 'Net Income', description: 'Final profit/loss', isCalculated: true }
//         ],
//         balanceSheet: [
//           // Main totals
//           { id: 'totalAssets', label: 'Total Assets', description: 'All company assets', isCalculated: true },
//           { id: 'totalLiabilities', label: 'Total Liabilities', description: 'All company liabilities', isCalculated: true },
//           { id: 'totalEquity', label: 'Total Equity', description: 'Owner\'s equity in the business', isCalculated: true },
          
//           // Asset categories
//           { id: 'currentAssets', label: 'Current Assets', description: 'Short-term assets', isCalculated: true },
//           { id: 'nonCurrentAssets', label: 'Non-Current Assets', description: 'Long-term assets', isCalculated: true },
          
//           // Accounts receivable specifically requested
//           { id: 'accountsReceivable', label: 'Accounts Receivable', description: 'Money owed by customers', accountType: 'AcctRec' },
          
//           // Liability categories
//           { id: 'currentLiabilities', label: 'Current Liabilities', description: 'Short-term liabilities', isCalculated: true },
//           { id: 'nonCurrentLiabilities', label: 'Non-Current Liabilities', description: 'Long-term liabilities', isCalculated: true },
//         ],
//         chartOfAccounts: getParentAccountOptions(
//           accountsData || [], 
//           contextFinancialData ? Object.values(contextFinancialData).flat() : [], 
//           'chartOfAccounts'
//         ) || []
//       }
//     } catch (error) {
//       console.error('Error in getGLAccountGroups:', error)
//       // Return safe defaults if there's an error
//       return {
//         incomeStatement: [],
//         balanceSheet: [],
//         chartOfAccounts: []
//       }
//     }
//   }
  
//   // Initialize with default GL account groups
//   const getDefaultGroups = () => {
//     try {
//       // If we have saved groups, restore them
//       if (block.chartConfig?.groupsToShow?.length) {
//         return block.chartConfig.groupsToShow.map(groupId => {
//           const groupConfig = block.chartConfig?.groupsConfig?.[groupId]
//           const groupDef = Object.values(getGLAccountGroups())
//             .flatMap(section => section)
//             .find(g => g.id === groupId)
          
//           if (!groupDef) return null

//           return {
//             id: groupId,
//             label: groupDef.label,
//             category: groupConfig?.category || 'incomeStatement',
//             enabled: groupConfig?.enabled !== false,
//             chartType: (groupConfig?.chartType || 'line') as 'line' | 'bar' | 'area',
//             color: groupConfig?.color || chartColors[0].value
//           }
//         }).filter(Boolean) as GLAccountGroup[]
//       }

//       // Return empty array if no saved groups
//       return []
//     } catch (error) {
//       console.error('Error in getDefaultGroups:', error)
//       return []
//     }
//   }

//   const [previewData, setPreviewData] = useState<PreviewDataState>(() => {
//     try {
//       // Get chronologically sorted months
//       const getChronologicalMonths = () => {
//         if (!contextFinancialData) return []
        
//         return Object.keys(contextFinancialData)
//           .filter(key => {
//             const parts = key.split('-')
//             return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
//           })
//           .map(key => {
//             const [monthName, year] = key.split('-')
//             const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
//                                'july', 'august', 'september', 'october', 'november', 'december']
//             const monthIndex = monthNames.indexOf(monthName.toLowerCase())
            
//             if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//               return null
//             }
            
//             const date = new Date(parseInt(year), monthIndex)
//             return { key, date }
//           })
//           .filter(item => item !== null)
//           .sort((a, b) => a!.date.getTime() - b!.date.getTime())
//           .map(item => item!.key)
//       }
      
//       const availableMonths = getChronologicalMonths()
      
//       return {
//         title: block.title || 'GL Account Analysis',
//         description: block.description || 'Compare GL account groups and trends over time',
//         showLegend: block.chartConfig?.showLegend !== false,
//         showGrid: block.chartConfig?.showGrid !== false,
//         dateRange: {
//           startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
//           endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
//         },
//         frequency: 'month',
//         groups: getDefaultGroups()
//       }
//     } catch (error) {
//       console.error('Error initializing previewData:', error)
//       // Return safe defaults if there's an error
//       return {
//         title: 'GL Account Analysis',
//         description: 'Compare GL account groups and trends over time',
//         showLegend: true,
//         showGrid: true,
//         dateRange: {
//           startMonth: '',
//           endMonth: ''
//         },
//         frequency: 'month',
//         groups: []
//       }
//     }
//   })

//   // Use external sidebar state if provided, otherwise use local state
//   const editSidebarOpen = onEditSidebarChange !== undefined ? isEditSidebarOpen : localEditSidebarOpen
//   const setEditSidebarOpen = onEditSidebarChange !== undefined ? onEditSidebarChange : setLocalEditSidebarOpen

//   // Update preview data when block changes
//   useEffect(() => {
//     try {
//       const getChronologicalMonths = () => {
//         if (!contextFinancialData) return []
        
//         return Object.keys(contextFinancialData)
//           .filter(key => {
//             const parts = key.split('-')
//             return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
//           })
//           .map(key => {
//             const [monthName, year] = key.split('-')
//             const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
//                                'july', 'august', 'september', 'october', 'november', 'december']
//             const monthIndex = monthNames.indexOf(monthName.toLowerCase())
            
//             if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//               return null
//             }
            
//             const date = new Date(parseInt(year), monthIndex)
//             return { key, date }
//           })
//           .filter(item => item !== null)
//           .sort((a, b) => a!.date.getTime() - b!.date.getTime())
//           .map(item => item!.key)
//       }
      
//       const availableMonths = getChronologicalMonths()

//       setPreviewData({
//         title: block.title || 'GL Account Analysis',
//         description: block.description || 'Compare GL account groups and trends over time',
//         showLegend: block.chartConfig?.showLegend !== false,
//         showGrid: block.chartConfig?.showGrid !== false,
//         dateRange: {
//           startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
//           endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
//         },
//         frequency: 'month',
//         groups: getDefaultGroups()
//       })
//     } catch (error) {
//       console.error('Error updating previewData:', error)
//       // Set safe defaults if there's an error
//       setPreviewData({
//         title: 'GL Account Analysis',
//         description: 'Compare GL account groups and trends over time',
//         showLegend: true,
//         showGrid: true,
//         dateRange: {
//           startMonth: '',
//           endMonth: ''
//         },
//         frequency: 'month',
//         groups: []
//       })
//     }
//   }, [block, contextFinancialData])

//   const handleEdit = (e: React.MouseEvent) => {
//     e.stopPropagation()
//     setEditSidebarOpen(true)
//   }
// >>>>>>> deploy

//     // Safety check: ensure financial data is properly loaded and structured
//     if (
//       isLoading ||
//       !contextFinancialData ||
//       typeof contextFinancialData !== "object"
//     ) {
//       // If we're in a board context (no onUpdate function), show a simplified view
//       if (!onUpdate) {
//         return (
//           <div className="flex flex-col items-center justify-center h-full bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 p-4">
//             <div className="text-center text-gray-500">
//               <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
//               <h3 className="text-sm font-medium mb-1">
//                 {block.title || "GL Account Chart"}
//               </h3>
//               <p className="text-xs">GL account analysis and trends</p>
//               <p className="text-xs mt-2 text-gray-400">
//                 Configure in report editor for full functionality
//               </p>
//             </div>
//           </div>
//         );
//       }

//       return (
//         <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
//           <div className="text-center text-gray-500">
//             <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin opacity-50" />
//             <p className="text-sm">Loading financial data...</p>
//           </div>
//         </div>
//       );
//     }

//     // Get dynamic GL account groups based on actual accounts data
//     const getGLAccountGroups = () => ({
//       incomeStatement: [
//         {
//           id: "revenue",
//           label: "Revenue",
//           description: "Total revenue",
//           codes: sectionMap.REVENUE,
//         },
//         {
//           id: "cogs",
//           label: "Cost of Goods Sold",
//           description: "Direct costs",
//           codes: sectionMap.COGS,
//         },
//         {
//           id: "grossProfit",
//           label: "Gross Profit",
//           description: "Revenue minus COGS",
//           isCalculated: true,
//         },
//         {
//           id: "opex",
//           label: "Operating Expenses",
//           description: "Operating costs",
//           codes: sectionMap.OPEX,
//         },
//         {
//           id: "operatingIncome",
//           label: "Operating Income",
//           description: "Gross profit minus OPEX",
//           isCalculated: true,
//         },
//         {
//           id: "otherIncome",
//           label: "Other Income",
//           description: "Non-operating income",
//           codes: sectionMap.OTHER_INCOME,
//         },
//         {
//           id: "otherExpenses",
//           label: "Other Expenses",
//           description: "Non-operating expenses",
//           codes: sectionMap.OTHER_EXPENSES,
//         },
//         {
//           id: "incomeBeforeTax",
//           label: "Income Before Tax",
//           description: "Operating income plus other items",
//           isCalculated: true,
//         },
//         {
//           id: "tax",
//           label: "Tax Expenses",
//           description: "Income taxes",
//           codes: sectionMap.TAX,
//         },
//         {
//           id: "netIncome",
//           label: "Net Income",
//           description: "Final profit/loss",
//           isCalculated: true,
//         },
//       ],
//       balanceSheet: [
//         // Main totals
//         {
//           id: "totalAssets",
//           label: "Total Assets",
//           description: "All company assets",
//           isCalculated: true,
//         },
//         {
//           id: "totalLiabilities",
//           label: "Total Liabilities",
//           description: "All company liabilities",
//           isCalculated: true,
//         },
//         {
//           id: "totalEquity",
//           label: "Total Equity",
//           description: "Owner's equity in the business",
//           isCalculated: true,
//         },

// <<<<<<< Feat/dashboard-tab-ui
//         // Asset categories
//         {
//           id: "currentAssets",
//           label: "Current Assets",
//           description: "Short-term assets",
//           isCalculated: true,
//         },
//         {
//           id: "nonCurrentAssets",
//           label: "Non-Current Assets",
//           description: "Long-term assets",
//           isCalculated: true,
//         },
// =======
//   const handleCancelEdit = () => {
//     try {
//       // Reset to current block state
//       const getChronologicalMonths = () => {
//         if (!contextFinancialData) return []
        
//         return Object.keys(contextFinancialData)
//           .filter(key => {
//             const parts = key.split('-')
//             return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
//           })
//           .map(key => {
//             const [monthName, year] = key.split('-')
//             const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
//                                'july', 'august', 'september', 'october', 'november', 'december']
//             const monthIndex = monthNames.indexOf(monthName.toLowerCase())
            
//             if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//               return null
//             }
            
//             const date = new Date(parseInt(year), monthIndex)
//             return { key, date }
//           })
//           .filter(item => item !== null)
//           .sort((a, b) => a!.date.getTime() - b!.date.getTime())
//           .map(item => item!.key)
//       }
      
//       const availableMonths = getChronologicalMonths()

//       setPreviewData({
//         title: block.title || 'GL Account Analysis',
//         description: block.description || 'Compare GL account groups and trends over time',
//         showLegend: block.chartConfig?.showLegend !== false,
//         showGrid: block.chartConfig?.showGrid !== false,
//         dateRange: {
//           startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
//           endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
//         },
//         frequency: 'month',
//         groups: getDefaultGroups()
//       })
//     } catch (error) {
//       console.error('Error in handleCancelEdit:', error)
//       // Set safe defaults if there's an error
//       setPreviewData({
//         title: 'GL Account Analysis',
//         description: 'Compare GL account groups and trends over time',
//         showLegend: true,
//         showGrid: true,
//         dateRange: {
//           startMonth: '',
//           endMonth: ''
//         },
//         frequency: 'month',
//         groups: []
//       })
//     }
//     setEditSidebarOpen(false)
//   }
// >>>>>>> deploy

//         // Accounts receivable specifically requested
//         {
//           id: "accountsReceivable",
//           label: "Accounts Receivable",
//           description: "Money owed by customers",
//           accountType: "AcctRec",
//         },

//         // Liability categories
//         {
//           id: "currentLiabilities",
//           label: "Current Liabilities",
//           description: "Short-term liabilities",
//           isCalculated: true,
//         },
//         {
//           id: "nonCurrentLiabilities",
//           label: "Non-Current Liabilities",
//           description: "Long-term liabilities",
//           isCalculated: true,
//         },
//       ],
//       chartOfAccounts: getParentAccountOptions(
//         accountsData,
//         contextFinancialData && typeof contextFinancialData === "object"
//           ? Object.values(contextFinancialData).flat()
//           : null,
//         "chartOfAccounts"
//       ),
//     });

//     // Initialize with default GL account groups
//     const getDefaultGroups = () => {
//       // If we have saved groups, restore them
//       if (block.chartConfig?.groupsToShow?.length) {
//         return block.chartConfig.groupsToShow
//           .map((groupId) => {
//             const groupConfig = block.chartConfig?.groupsConfig?.[groupId];
//             const groupDef = Object.values(getGLAccountGroups())
//               .flatMap((section) => section)
//               .find((g) => g.id === groupId);

//             if (!groupDef) return null;

//             return {
//               id: groupId,
//               label: groupDef.label,
//               category: groupConfig?.category || "incomeStatement",
//               enabled: groupConfig?.enabled !== false,
//               chartType: (groupConfig?.chartType || "line") as
//                 | "line"
//                 | "bar"
//                 | "area",
//               color: groupConfig?.color || chartColors[0].value,
//             };
//           })
//           .filter(Boolean) as GLAccountGroup[];
//       }

//       // Return empty array if no saved groups
//       return [];
//     };

//     const [previewData, setPreviewData] = useState<PreviewDataState>(() => {
//       // Get chronologically sorted months
//       const getChronologicalMonths = () => {
//         if (!contextFinancialData || typeof contextFinancialData !== "object")
//           return [];

//         try {
//           return Object.keys(contextFinancialData)
//             .filter((key) => {
//               if (!key || typeof key !== "string") return false;
//               const parts = key.split("-");
//               return (
//                 parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
//               );
//             })
//             .map((key) => {
//               if (!key || typeof key !== "string") return null;
//               const [monthName, year] = key.split("-");
//               const monthNames = [
//                 "january",
//                 "february",
//                 "march",
//                 "april",
//                 "may",
//                 "june",
//                 "july",
//                 "august",
//                 "september",
//                 "october",
//                 "november",
//                 "december",
//               ];
//               const monthIndex = monthNames.indexOf(monthName.toLowerCase());

//               if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//                 return null;
//               }

//               const date = new Date(parseInt(year), monthIndex);
//               return { key, date };
//             })
//             .filter((item) => item !== null)
//             .sort((a, b) => a!.date.getTime() - b!.date.getTime())
//             .map((item) => item!.key);
//         } catch (error) {
//           console.warn("Error processing financial data keys:", error);
//           return [];
//         }
//       };

//       const availableMonths = getChronologicalMonths();

//       return {
//         title: block.title || "GL Account Analysis",
//         description:
//           block.description || "Compare GL account groups and trends over time",
//         showLegend: block.chartConfig?.showLegend !== false,
//         showGrid: block.chartConfig?.showGrid !== false,
//         dateRange: {
//           startMonth:
//             block.chartConfig?.dateRange?.startMonth ||
//             (availableMonths.length > 0 ? availableMonths[0] : ""),
//           endMonth:
//             block.chartConfig?.dateRange?.endMonth ||
//             (availableMonths.length > 0
//               ? availableMonths[availableMonths.length - 1]
//               : ""),
//         },
//         frequency: "month",
//         groups: getDefaultGroups(),
//       };
//     });

//     // Use external sidebar state if provided, otherwise use local state
//     const editSidebarOpen =
//       onEditSidebarChange !== undefined
//         ? isEditSidebarOpen
//         : localEditSidebarOpen;
//     const setEditSidebarOpen =
//       onEditSidebarChange !== undefined
//         ? onEditSidebarChange
//         : setLocalEditSidebarOpen;

//     // Update preview data when block changes
//     useEffect(() => {
//       const getChronologicalMonths = () => {
//         if (!contextFinancialData || typeof contextFinancialData !== "object")
//           return [];

//         try {
//           return Object.keys(contextFinancialData)
//             .filter((key) => {
//               if (!key || typeof key !== "string") return false;
//               const parts = key.split("-");
//               return (
//                 parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
//               );
//             })
//             .map((key) => {
//               if (!key || typeof key !== "string") return null;
//               const [monthName, year] = key.split("-");
//               const monthNames = [
//                 "january",
//                 "february",
//                 "march",
//                 "april",
//                 "may",
//                 "june",
//                 "july",
//                 "august",
//                 "september",
//                 "october",
//                 "november",
//                 "december",
//               ];
//               const monthIndex = monthNames.indexOf(monthName.toLowerCase());

//               if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//                 return null;
//               }

//               const date = new Date(parseInt(year), monthIndex);
//               return { key, date };
//             })
//             .filter((item) => item !== null)
//             .sort((a, b) => a!.date.getTime() - b!.date.getTime())
//             .map((item) => item!.key);
//         } catch (error) {
//           console.warn("Error processing financial data keys:", error);
//           return [];
//         }
//       };

//       const availableMonths = getChronologicalMonths();

//       setPreviewData({
//         title: block.title || "GL Account Analysis",
//         description:
//           block.description || "Compare GL account groups and trends over time",
//         showLegend: block.chartConfig?.showLegend !== false,
//         showGrid: block.chartConfig?.showGrid !== false,
//         dateRange: {
//           startMonth:
//             block.chartConfig?.dateRange?.startMonth ||
//             (availableMonths.length > 0 ? availableMonths[0] : ""),
//           endMonth:
//             block.chartConfig?.dateRange?.endMonth ||
//             (availableMonths.length > 0
//               ? availableMonths[availableMonths.length - 1]
//               : ""),
//         },
//         frequency: "month",
//         groups: getDefaultGroups(),
//       });
//     }, [block, contextFinancialData]);

//     const handleEdit = (e: React.MouseEvent) => {
//       e.stopPropagation();
//       setEditSidebarOpen(true);
//     };

//     const handleSaveEdit = () => {
//       // Only save groups that exist in previewData
//       const groupsToSave =
//         previewData.groups.length > 0
//           ? previewData.groups.map((g) => g.id)
//           : [];
//       const groupsConfig = previewData.groups.reduce((acc, group) => {
//         acc[group.id] = {
//           chartType: group.chartType,
//           color: group.color,
//           category: group.category,
//           enabled: group.enabled,
//         };
//         return acc;
//       }, {} as Record<string, { chartType: "line" | "bar" | "area"; color: string; category: string; enabled: boolean }>);

//       const updatedBlock: GLAccountChartBlock = {
//         ...block,
//         title: previewData.title,
//         description: previewData.description,
//         chartConfig: {
//           chartType: previewData.groups[0]?.chartType || "line",
//           showLegend: previewData.showLegend,
//           showGrid: previewData.showGrid,
//           groupsToShow: groupsToSave,
//           dateRange: previewData.dateRange,
//           groupsConfig: groupsConfig,
//         },
//       };

//       onUpdate(updatedBlock);
//       setEditSidebarOpen(false);
//     };

//     const handleCancelEdit = () => {
//       // Reset to current block state
//       const getChronologicalMonths = () => {
//         if (!contextFinancialData || typeof contextFinancialData !== "object")
//           return [];

//         try {
//           return Object.keys(contextFinancialData)
//             .filter((key) => {
//               if (!key || typeof key !== "string") return false;
//               const parts = key.split("-");
//               return (
//                 parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
//               );
//             })
//             .map((key) => {
//               if (!key || typeof key !== "string") return null;
//               const [monthName, year] = key.split("-");
//               const monthNames = [
//                 "january",
//                 "february",
//                 "march",
//                 "april",
//                 "may",
//                 "june",
//                 "july",
//                 "august",
//                 "september",
//                 "october",
//                 "november",
//                 "december",
//               ];
//               const monthIndex = monthNames.indexOf(monthName.toLowerCase());

//               if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//                 return null;
//               }

//               const date = new Date(parseInt(year), monthIndex);
//               return { key, date };
//             })
//             .filter((item) => item !== null)
//             .sort((a, b) => a!.date.getTime() - b!.date.getTime())
//             .map((item) => item!.key);
//         } catch (error) {
//           console.warn("Error processing financial data keys:", error);
//           return [];
//         }
//       };

//       const availableMonths = getChronologicalMonths();

//       setPreviewData({
//         title: block.title || "GL Account Analysis",
//         description:
//           block.description || "Compare GL account groups and trends over time",
//         showLegend: block.chartConfig?.showLegend !== false,
//         showGrid: block.chartConfig?.showGrid !== false,
//         dateRange: {
//           startMonth:
//             block.chartConfig?.dateRange?.startMonth ||
//             (availableMonths.length > 0 ? availableMonths[0] : ""),
//           endMonth:
//             block.chartConfig?.dateRange?.endMonth ||
//             (availableMonths.length > 0
//               ? availableMonths[availableMonths.length - 1]
//               : ""),
//         },
//         frequency: "month",
//         groups: getDefaultGroups(),
//       });
//       setEditSidebarOpen(false);
//     };

//     const updatePreviewData = (field: string, value: any) => {
//       setPreviewData((prev) => {
//         return { ...prev, [field]: value };
//       });
//     };

//     const updateGroup = (groupId: string, updates: Partial<GLAccountGroup>) => {
//       setPreviewData((prev) => {
//         const updatedGroups = prev.groups.map((g) =>
//           g.id === groupId ? { ...g, ...updates } : g
//         );
//         return {
//           ...prev,
//           groups: updatedGroups,
//         };
//       });
//     };

//     const addGroup = (
//       groupId: string,
//       category: "incomeStatement" | "balanceSheet" | "chartOfAccounts"
//     ) => {
//       const groupDef = getGLAccountGroups()[category].find(
//         (g) => g.id === groupId
//       );
//       if (!groupDef) return;

//       const newGroup: GLAccountGroup = {
//         id: groupId,
//         label: groupDef.label,
//         category,
//         enabled: true,
//         chartType: "line",
//         color:
//           chartColors[previewData.groups.length % chartColors.length].value,
//       };

//       setPreviewData((prev) => {
//         return {
//           ...prev,
//           groups: [...prev.groups, newGroup],
//         };
//       });
//     };

//     const removeGroup = (groupId: string) => {
//       setPreviewData((prev) => {
//         return {
//           ...prev,
//           groups: prev.groups.filter((g) => g.id !== groupId),
//         };
//       });
//     };

//     // Get available months
//     const getAvailableMonths = () => {
//       if (!contextFinancialData || typeof contextFinancialData !== "object")
//         return [];

//       try {
//         return Object.keys(contextFinancialData)
//           .filter((key) => {
//             if (!key || typeof key !== "string") return false;
//             const parts = key.split("-");
//             return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
//           })
//           .map((key) => {
//             if (!key || typeof key !== "string") return null;
//             const [monthName, year] = key.split("-");
//             const monthNames = [
//               "january",
//               "february",
//               "march",
//               "april",
//               "may",
//               "june",
//               "july",
//               "august",
//               "september",
//               "october",
//               "november",
//               "december",
//             ];
//             const monthIndex = monthNames.indexOf(monthName.toLowerCase());

//             if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
//               return null;
//             }

//             const monthNumber = monthIndex + 1;
//             const yearNumber = parseInt(year);
//             const date = new Date(yearNumber, monthIndex);

//             return {
//               key,
//               value: key,
//               label: format(date, "MMM yyyy"),
//               date,
//               month: monthNumber,
//               year: yearNumber,
//             };
//           })
//           .filter((item) => item !== null)
//           .sort((a, b) => a!.date.getTime() - b!.date.getTime());
//       } catch (error) {
//         console.warn(
//           "Error processing financial data keys in getAvailableMonths:",
//           error
//         );
//         return [];
//       }
//     };

//     const renderSidebar = () => {
//       if (!editSidebarOpen) return null;

//       const sidebarContent = (
//         <>
//           {/* Backdrop overlay */}
//           <div
//             className="fixed inset-0 bg-black bg-opacity-25 z-40"
//             onClick={handleCancelEdit}
//           />

//           {/* Right Sidebar */}
//           <div className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 flex flex-col border-l border-gray-100">
//             {showMetricsView ? (
//               // Metrics Selection View
//               <div className="flex flex-col h-full">
//                 {/* Header */}
//                 <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
//                   <div className="flex items-center gap-2">
//                     <Button
//                       variant="ghost"
//                       size="sm"
//                       onClick={() => setShowMetricsView(false)}
//                       className="h-8 w-8 p-0 mr-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50"
//                     >
//                       <ArrowLeft className="h-4 w-4" />
//                     </Button>
//                     <h2 className="text-base font-semibold text-gray-900">
//                       Add Metrics
//                     </h2>
//                   </div>
//                   <Button
//                     variant="ghost"
//                     size="sm"
//                     onClick={handleCancelEdit}
//                     className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600 hover:bg-gray-50"
//                   >
//                     <X className="h-4 w-4" />
//                   </Button>
//                 </div>

//                 {/* Metrics Content */}
//                 <div className="flex-1 overflow-y-auto">
//                   <div className="p-6 space-y-4">
//                     {/* Search Bar */}
//                     <div className="relative">
//                       <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//                         <Search className="h-4 w-4 text-gray-400" />
//                       </div>
//                       <Input
//                         type="text"
//                         placeholder="Search metrics..."
//                         value={searchQuery}
//                         onChange={(e) => {
//                           setSearchQuery(e.target.value);
//                           // Auto-expand sections with matching results
//                           if (e.target.value.trim()) {
//                             const newExpandedState = {
//                               incomeStatement: sectionHasSearchResults(
//                                 getGLAccountGroups().incomeStatement
//                               ),
//                               balanceSheet: sectionHasSearchResults(
//                                 getGLAccountGroups().balanceSheet
//                               ),
//                               chartOfAccounts: sectionHasSearchResults(
//                                 getGLAccountGroups().chartOfAccounts
//                               ),
//                             };
//                             setExpandedSections(newExpandedState);
//                           } else {
//                             // Collapse all when search is cleared
//                             setExpandedSections({
//                               incomeStatement: false,
//                               balanceSheet: false,
//                               chartOfAccounts: false,
//                             });
//                           }
//                         }}
//                         className="pl-10 h-9 text-sm border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 w-full"
//                       />
//                     </div>

//                     {/* Income Statement Section */}
//                     {sectionHasSearchResults(
//                       getGLAccountGroups().incomeStatement
//                     ) && (
//                       <Collapsible
//                         open={expandedSections.incomeStatement}
//                         onOpenChange={(isOpen) =>
//                           setExpandedSections((prev) => ({
//                             ...prev,
//                             incomeStatement: isOpen,
//                           }))
//                         }
//                         className="space-y-2"
//                       >
//                         <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">
//                           <div className="flex items-center">
//                             <span>Income Statement</span>
//                             <span className="ml-2 text-xs text-gray-500">
//                               {
//                                 filterMetrics(
//                                   getGLAccountGroups().incomeStatement.filter(
//                                     (g) =>
//                                       !previewData.groups.some(
//                                         (pg) => pg.id === g.id
//                                       )
//                                   ),
//                                   searchQuery
//                                 ).length
//                               }{" "}
//                               available
//                             </span>
//                           </div>
//                           {expandedSections.incomeStatement ? (
//                             <ChevronDown className="w-4 h-4 text-gray-500" />
//                           ) : (
//                             <ChevronRight className="w-4 h-4 text-gray-500" />
//                           )}
//                         </CollapsibleTrigger>
//                         <CollapsibleContent className="pl-4 space-y-1">
//                           {filterMetrics(
//                             getGLAccountGroups().incomeStatement,
//                             searchQuery
//                           ).map((groupDef) => {
//                             const isAlreadyAdded = previewData.groups.some(
//                               (g) => g.id === groupDef.id
//                             );
//                             return (
//                               <button
//                                 key={groupDef.id}
//                                 onClick={() => {
//                                   if (isAlreadyAdded) {
//                                     // Find the group in previewData and remove it
//                                     const groupToRemove =
//                                       previewData.groups.find(
//                                         (g) => g.id === groupDef.id
//                                       );
//                                     if (groupToRemove) {
//                                       removeGroup(groupToRemove.id);
//                                     }
//                                   } else {
//                                     addGroup(groupDef.id, "incomeStatement");
//                                   }
//                                 }}
//                                 className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
//                                   isAlreadyAdded
//                                     ? "text-blue-600 cursor-pointer bg-blue-50/50"
//                                     : "text-gray-600 hover:bg-gray-50 hover:text-blue-600 cursor-pointer"
//                                 }`}
//                                 title={
//                                   isAlreadyAdded
//                                     ? "Click to remove"
//                                     : groupDef.description
//                                 }
//                               >
//                                 <div className="flex items-center justify-between">
//                                   <span>{groupDef.label}</span>
//                                   {isAlreadyAdded && (
//                                     <X className="h-4 w-4 text-blue-600 hover:text-blue-800" />
//                                   )}
//                                 </div>
//                               </button>
//                             );
//                           })}
//                         </CollapsibleContent>
//                       </Collapsible>
//                     )}

//                     {/* Balance Sheet Section */}
//                     {sectionHasSearchResults(
//                       getGLAccountGroups().balanceSheet
//                     ) && (
//                       <Collapsible
//                         open={expandedSections.balanceSheet}
//                         onOpenChange={(isOpen) =>
//                           setExpandedSections((prev) => ({
//                             ...prev,
//                             balanceSheet: isOpen,
//                           }))
//                         }
//                         className="space-y-2"
//                       >
//                         <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">
//                           <div className="flex items-center">
//                             <span>Balance Sheet</span>
//                             <span className="ml-2 text-xs text-gray-500">
//                               {
//                                 filterMetrics(
//                                   getGLAccountGroups().balanceSheet.filter(
//                                     (g) =>
//                                       !previewData.groups.some(
//                                         (pg) => pg.id === g.id
//                                       )
//                                   ),
//                                   searchQuery
//                                 ).length
//                               }{" "}
//                               available
//                             </span>
//                           </div>
//                           {expandedSections.balanceSheet ? (
//                             <ChevronDown className="w-4 h-4 text-gray-500" />
//                           ) : (
//                             <ChevronRight className="w-4 h-4 text-gray-500" />
//                           )}
//                         </CollapsibleTrigger>
//                         <CollapsibleContent className="pl-4 space-y-1">
//                           {filterMetrics(
//                             getGLAccountGroups().balanceSheet,
//                             searchQuery
//                           ).map((groupDef) => {
//                             const isAlreadyAdded = previewData.groups.some(
//                               (g) => g.id === groupDef.id
//                             );
//                             return (
//                               <button
//                                 key={groupDef.id}
//                                 onClick={() => {
//                                   if (isAlreadyAdded) {
//                                     // Find the group in previewData and remove it
//                                     const groupToRemove =
//                                       previewData.groups.find(
//                                         (g) => g.id === groupDef.id
//                                       );
//                                     if (groupToRemove) {
//                                       removeGroup(groupToRemove.id);
//                                     }
//                                   } else {
//                                     addGroup(groupDef.id, "balanceSheet");
//                                   }
//                                 }}
//                                 className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
//                                   isAlreadyAdded
//                                     ? "text-blue-600 cursor-pointer bg-blue-50/50"
//                                     : "text-gray-600 hover:bg-gray-50 hover:text-blue-600 cursor-pointer"
//                                 }`}
//                                 title={
//                                   isAlreadyAdded
//                                     ? "Click to remove"
//                                     : groupDef.description
//                                 }
//                               >
//                                 <div className="flex items-center justify-between">
//                                   <span>{groupDef.label}</span>
//                                   {isAlreadyAdded && (
//                                     <X className="h-4 w-4 text-blue-600 hover:text-blue-800" />
//                                   )}
//                                 </div>
//                               </button>
//                             );
//                           })}
//                         </CollapsibleContent>
//                       </Collapsible>
//                     )}

//                     {/* Chart of Accounts Section */}
//                     {sectionHasSearchResults(
//                       getGLAccountGroups().chartOfAccounts
//                     ) && (
//                       <Collapsible
//                         open={expandedSections.chartOfAccounts}
//                         onOpenChange={(isOpen) =>
//                           setExpandedSections((prev) => ({
//                             ...prev,
//                             chartOfAccounts: isOpen,
//                           }))
//                         }
//                         className="space-y-2"
//                       >
//                         <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">
//                           <div className="flex items-center">
//                             <span>Chart of Accounts</span>
//                             <span className="ml-2 text-xs text-gray-500">
//                               {
//                                 filterMetrics(
//                                   getGLAccountGroups().chartOfAccounts.filter(
//                                     (g) =>
//                                       !previewData.groups.some(
//                                         (pg) => pg.id === g.id
//                                       )
//                                   ),
//                                   searchQuery
//                                 ).length
//                               }{" "}
//                               available
//                             </span>
//                           </div>
//                           {expandedSections.chartOfAccounts ? (
//                             <ChevronDown className="w-4 h-4 text-gray-500" />
//                           ) : (
//                             <ChevronRight className="w-4 h-4 text-gray-500" />
//                           )}
//                         </CollapsibleTrigger>
//                         <CollapsibleContent className="pl-4 space-y-1">
//                           {filterMetrics(
//                             getGLAccountGroups().chartOfAccounts,
//                             searchQuery
//                           ).map((groupDef) => {
//                             const isAlreadyAdded = previewData.groups.some(
//                               (g) => g.id === groupDef.id
//                             );
//                             return (
//                               <button
//                                 key={groupDef.id}
//                                 onClick={() => {
//                                   if (isAlreadyAdded) {
//                                     // Find the group in previewData and remove it
//                                     const groupToRemove =
//                                       previewData.groups.find(
//                                         (g) => g.id === groupDef.id
//                                       );
//                                     if (groupToRemove) {
//                                       removeGroup(groupToRemove.id);
//                                     }
//                                   } else {
//                                     addGroup(groupDef.id, "chartOfAccounts");
//                                   }
//                                 }}
//                                 className={`text-left w-full px-3 py-2 text-sm rounded-lg transition-colors ${
//                                   isAlreadyAdded
//                                     ? "text-blue-600 cursor-pointer bg-blue-50/50"
//                                     : "text-gray-600 hover:bg-gray-50 hover:text-blue-600 cursor-pointer"
//                                 }`}
//                                 title={
//                                   isAlreadyAdded
//                                     ? "Click to remove"
//                                     : groupDef.description
//                                 }
//                               >
//                                 <div className="flex items-center justify-between">
//                                   <span>{groupDef.label}</span>
//                                   {isAlreadyAdded && (
//                                     <X className="h-4 w-4 text-blue-600 hover:text-blue-800" />
//                                   )}
//                                 </div>
//                               </button>
//                             );
//                           })}
//                         </CollapsibleContent>
//                       </Collapsible>
//                     )}

//                     {/* No Results Message */}
//                     {searchQuery.trim() &&
//                       !sectionHasSearchResults(
//                         getGLAccountGroups().incomeStatement
//                       ) &&
//                       !sectionHasSearchResults(
//                         getGLAccountGroups().balanceSheet
//                       ) &&
//                       !sectionHasSearchResults(
//                         getGLAccountGroups().chartOfAccounts
//                       ) && (
//                         <div className="text-center py-8 text-gray-500">
//                           <p>No metrics found matching "{searchQuery}"</p>
//                         </div>
//                       )}
//                   </div>
//                 </div>
//               </div>
//             ) : (
//               // Main Settings View
//               <>
//                 {/* Header */}
//                 <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
//                   <div className="flex items-center gap-2">
//                     <Folder className="h-5 w-5 text-blue-600" />
//                     <h2 className="text-base font-semibold text-gray-900">
//                       GL Account Chart Settings
//                     </h2>
//                   </div>
//                   <Button
//                     variant="ghost"
//                     size="sm"
//                     onClick={handleCancelEdit}
//                     className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600 hover:bg-gray-50"
//                   >
//                     <X className="h-4 w-4" />
//                   </Button>
//                 </div>

//                 {/* Content */}
//                 <div className="flex-1 overflow-y-auto">
//                   <div className="p-6 space-y-8">
//                     {/* Chart Title */}
//                     <div className="space-y-3">
//                       <Label className="text-sm font-medium text-gray-700">
//                         Title
//                       </Label>
//                       <Input
//                         value={previewData.title}
//                         onChange={(e) =>
//                           updatePreviewData("title", e.target.value)
//                         }
//                         placeholder="GL Account chart title"
//                         className="h-9 text-sm border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
//                       />
//                     </div>

//                     {/* GL Account Groups */}
//                     <div className="space-y-4">
//                       <div className="flex items-center justify-between">
//                         <Label className="text-sm font-medium text-gray-700">
//                           GL Account Groups
//                         </Label>
//                         <span className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded">
//                           {previewData.groups.filter((g) => g.enabled).length}{" "}
//                           selected
//                         </span>
//                       </div>

//                       <div className="space-y-4">
//                         {previewData.groups.map((group) => (
//                           <div
//                             key={group.id}
//                             className={`p-4 border rounded-lg transition-all ${
//                               group.enabled
//                                 ? "border-blue-200 bg-white"
//                                 : "border-gray-100 bg-gray-50/50"
//                             }`}
//                           >
//                             {/* Group Header */}
//                             <div className="flex items-center justify-between mb-4">
//                               <div className="flex items-center space-x-3">
//                                 <Popover>
//                                   <PopoverTrigger asChild>
//                                     <button
//                                       className="w-6 h-6 rounded border border-gray-300 hover:border-gray-400 transition-colors"
//                                       style={{
//                                         backgroundColor: group.enabled
//                                           ? group.color
//                                           : "#e5e7eb",
//                                       }}
//                                       disabled={!group.enabled}
//                                     />
//                                   </PopoverTrigger>
//                                   <PopoverContent
//                                     className="w-40 p-3 bg-white border border-gray-200 shadow-lg"
//                                     side="right"
//                                     align="start"
//                                     sideOffset={10}
//                                   >
//                                     <div className="grid grid-cols-4 gap-1.5">
//                                       {chartColors.map((color) => (
//                                         <button
//                                           key={color.value}
//                                           onClick={() =>
//                                             updateGroup(group.id, {
//                                               color: color.value,
//                                             })
//                                           }
//                                           className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
//                                             group.color === color.value
//                                               ? "border-gray-900 ring-2 ring-blue-500"
//                                               : "border-gray-300"
//                                           }`}
//                                           style={{
//                                             backgroundColor: color.color,
//                                           }}
//                                           title={color.label}
//                                         />
//                                       ))}
//                                     </div>
//                                   </PopoverContent>
//                                 </Popover>
//                                 <div>
//                                   <div className="text-sm font-medium text-gray-900">
//                                     {group.label}
//                                   </div>
//                                   <div className="text-xs text-gray-500 capitalize">
//                                     {group.category
//                                       .replace(/([A-Z])/g, " $1")
//                                       .trim()}
//                                   </div>
//                                 </div>
//                               </div>
//                               <div className="flex items-center space-x-2">
//                                 {/* Toggle */}
//                                 <button
//                                   onClick={() =>
//                                     updateGroup(group.id, {
//                                       enabled: !group.enabled,
//                                     })
//                                   }
//                                   className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
//                                     group.enabled
//                                       ? "bg-blue-500"
//                                       : "bg-gray-400"
//                                   }`}
//                                 >
//                                   <span
//                                     className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
//                                       group.enabled
//                                         ? "translate-x-6"
//                                         : "translate-x-1"
//                                     }`}
//                                   />
//                                 </button>
//                                 {/* Remove button */}
//                                 <Button
//                                   size="sm"
//                                   variant="ghost"
//                                   onClick={() => removeGroup(group.id)}
//                                   className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
//                                 >
//                                   <X className="w-3 h-3" />
//                                 </Button>
//                               </div>
//                             </div>

//                             {/* Chart Type Dropdown */}
//                             {group.enabled && (
//                               <div className="space-y-3">
//                                 <div className="flex items-center space-x-3">
//                                   <Label className="text-xs text-gray-500 uppercase tracking-wide w-16">
//                                     Chart Type
//                                   </Label>
//                                   <Select
//                                     value={group.chartType}
//                                     onValueChange={(value) =>
//                                       updateGroup(group.id, {
//                                         chartType: value as
//                                           | "line"
//                                           | "bar"
//                                           | "area",
//                                       })
//                                     }
//                                   >
//                                     <SelectTrigger className="h-8 w-28 text-sm border-gray-200">
//                                       <SelectValue />
//                                     </SelectTrigger>
//                                     <SelectContent className="bg-white border border-gray-200 shadow-lg">
//                                       {chartTypeOptions.map((option) => {
//                                         const IconComponent = option.icon;
//                                         return (
//                                           <SelectItem
//                                             key={option.value}
//                                             value={option.value}
//                                           >
//                                             <div className="flex items-center space-x-2">
//                                               <IconComponent className="w-3 h-3" />
//                                               <span>{option.label}</span>
//                                             </div>
//                                           </SelectItem>
//                                         );
//                                       })}
//                                     </SelectContent>
//                                   </Select>
//                                 </div>
//                               </div>
//                             )}
//                           </div>
//                         ))}
//                       </div>

//                       {/* Add Metrics Button */}
//                       <Button
//                         variant="outline"
//                         className="w-full border-dashed border-gray-300 hover:border-blue-500 hover:bg-blue-50 text-gray-600 hover:text-blue-600"
//                         onClick={() => setShowMetricsView(true)}
//                       >
//                         <Plus className="w-4 h-4 mr-2" />
//                         Add Metrics
//                       </Button>
//                     </div>

//                     <div className="h-px bg-gray-200" />

//                     {/* Date Range */}
//                     <div className="space-y-4">
//                       <Label className="text-sm font-medium text-gray-700">
//                         Date Range
//                       </Label>

//                       <div className="grid grid-cols-2 gap-3">
//                         <div className="space-y-2">
//                           <Label className="text-xs text-gray-500 uppercase tracking-wide">
//                             From
//                           </Label>
//                           <Select
//                             value={previewData.dateRange.startMonth || ""}
//                             onValueChange={(value) =>
//                               updatePreviewData("dateRange", {
//                                 ...previewData.dateRange,
//                                 startMonth: value,
//                               })
//                             }
//                           >
//                             <SelectTrigger className="h-9 text-sm border-gray-200 bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
//                               <SelectValue placeholder="Start month" />
//                             </SelectTrigger>
//                             <SelectContent className="bg-white border border-gray-200 shadow-lg max-h-[200px] overflow-y-auto">
//                               {getAvailableMonths().map((month) => (
//                                 <SelectItem
//                                   key={month!.value}
//                                   value={month!.value}
//                                 >
//                                   {month!.label}
//                                 </SelectItem>
//                               ))}
//                             </SelectContent>
//                           </Select>
//                         </div>
//                         <div className="space-y-2">
//                           <Label className="text-xs text-gray-500 uppercase tracking-wide">
//                             To
//                           </Label>
//                           <Select
//                             value={previewData.dateRange.endMonth || ""}
//                             onValueChange={(value) =>
//                               updatePreviewData("dateRange", {
//                                 ...previewData.dateRange,
//                                 endMonth: value,
//                               })
//                             }
//                           >
//                             <SelectTrigger className="h-9 text-sm border-gray-200 bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
//                               <SelectValue placeholder="End month" />
//                             </SelectTrigger>
//                             <SelectContent className="bg-white border border-gray-200 shadow-lg max-h-[200px] overflow-y-auto">
//                               {getAvailableMonths().map((month) => (
//                                 <SelectItem
//                                   key={month!.value}
//                                   value={month!.value}
//                                 >
//                                   {month!.label}
//                                 </SelectItem>
//                               ))}
//                             </SelectContent>
//                           </Select>
//                         </div>
//                       </div>
//                     </div>

//                     <div className="h-px bg-gray-200" />

//                     {/* Display Options */}
//                     <div className="space-y-4">
//                       <Label className="text-sm font-medium text-gray-700">
//                         Display Options
//                       </Label>

//                       <div className="space-y-4">
//                         <div className="flex items-center justify-between">
//                           <span className="text-sm text-gray-600">Legend</span>
//                           <button
//                             onClick={() =>
//                               updatePreviewData(
//                                 "showLegend",
//                                 !previewData.showLegend
//                               )
//                             }
//                             className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
//                               previewData.showLegend
//                                 ? "bg-blue-500"
//                                 : "bg-gray-400"
//                             }`}
//                           >
//                             <span
//                               className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
//                                 previewData.showLegend
//                                   ? "translate-x-6"
//                                   : "translate-x-1"
//                               }`}
//                             />
//                           </button>
//                         </div>

//                         <div className="flex items-center justify-between">
//                           <span className="text-sm text-gray-600">
//                             Grid lines
//                           </span>
//                           <button
//                             onClick={() =>
//                               updatePreviewData(
//                                 "showGrid",
//                                 !previewData.showGrid
//                               )
//                             }
//                             className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
//                               previewData.showGrid
//                                 ? "bg-blue-500"
//                                 : "bg-gray-400"
//                             }`}
//                           >
//                             <span
//                               className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
//                                 previewData.showGrid
//                                   ? "translate-x-6"
//                                   : "translate-x-1"
//                               }`}
//                             />
//                           </button>
//                         </div>
//                       </div>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Footer */}
//                 <div className="flex justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
//                   <Button
//                     variant="outline"
//                     onClick={handleCancelEdit}
//                     className="flex-1"
//                   >
//                     Cancel
//                   </Button>
//                   <Button
//                     onClick={handleSaveEdit}
//                     className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
//                   >
//                     Save Changes
//                   </Button>
//                 </div>
//               </>
//             )}
//           </div>
//         </>
//       );

//       return createPortal(sidebarContent, document.body);
//     };

// <<<<<<< Feat/dashboard-tab-ui
//     // Get preview chart config
//     const getPreviewChartConfig = () => {
//       // Debug: Log the data we're working with
//       console.log("=== GL ACCOUNT CHART DEBUG ===");
//       console.log("Context Financial Data:", contextFinancialData);
//       console.log("Accounts Data:", accountsData);
//       console.log("Preview Data Groups:", previewData.groups);
// =======
//   // Get preview chart config
//   const getPreviewChartConfig = () => {
//     // Safety check: ensure previewData and dateRange exist
//     if (!previewData || !previewData.dateRange) {
//       console.log('Preview data not fully initialized yet')
//       return {
//         data: [],
//         groups: [],
//         showLegend: true,
//         showGrid: true
//       }
//     }
    
//     // Debug: Log the data we're working with
//     console.log('=== GL ACCOUNT CHART DEBUG ===')
//     console.log('Context Financial Data:', contextFinancialData)
//     console.log('Accounts Data:', accountsData)
//     console.log('Preview Data Groups:', previewData.groups)
//     console.log('Preview Data Date Range:', previewData.dateRange)
    
//     const enabledGroups = previewData.groups
//       .filter(g => g.enabled)
//       .map(g => ({
//         id: g.id,
//         chartType: g.chartType,
//         color: g.color,
//         label: g.label // Include the label for display
//       }))

//     console.log('Enabled Groups:', enabledGroups)

//     // Ensure we have safe date range values
//     const safeDateRange = {
//       startMonth: previewData.dateRange?.startMonth || '',
//       endMonth: previewData.dateRange?.endMonth || ''
//     }
    
//     console.log('Safe Date Range:', safeDateRange)

//     // Use the new calculation utility
//     const chartData = calculateChartData(
//       contextFinancialData || {},
//       enabledGroups.map(g => g.id),
//       safeDateRange,
//       accountsData || undefined
//     )

//     console.log('Calculated Chart Data:', chartData)

//     return {
//       data: chartData,
//       groups: enabledGroups,
//       showLegend: previewData.showLegend,
//       showGrid: previewData.showGrid
//     }
//   }
// >>>>>>> deploy

//       const enabledGroups = previewData.groups
//         .filter((g) => g.enabled)
//         .map((g) => ({
//           id: g.id,
//           chartType: g.chartType,
//           color: g.color,
//           label: g.label, // Include the label for display
//         }));

//       console.log("Enabled Groups:", enabledGroups);

//       // Use the new calculation utility
//       const chartData = calculateChartData(
//         contextFinancialData || {},
//         enabledGroups.map((g) => g.id),
//         previewData.dateRange,
//         accountsData || undefined
//       );

//       console.log("Calculated Chart Data:", chartData);

//       return {
//         data: chartData,
//         groups: enabledGroups,
//         showLegend: previewData.showLegend,
//         showGrid: previewData.showGrid,
//       };
//     };

//     const [expandedSections, setExpandedSections] = useState<
//       Record<string, boolean>
//     >({
//       incomeStatement: false,
//       balanceSheet: false,
//       chartOfAccounts: false,
//     });
//     const [searchQuery, setSearchQuery] = useState("");

//     const filterMetrics = (metrics: any[], query: string) => {
//       if (!query.trim()) return metrics;
//       const searchLower = query.toLowerCase();
//       return metrics.filter(
//         (metric) =>
//           metric.label.toLowerCase().includes(searchLower) ||
//           metric.description?.toLowerCase().includes(searchLower)
//       );
//     };

// <<<<<<< Feat/dashboard-tab-ui
//     const sectionHasSearchResults = (sectionMetrics: any[]) => {
//       if (!searchQuery.trim()) return true;
//       return filterMetrics(sectionMetrics, searchQuery).length > 0;
//     };

//     return (
//       <div
//         className={`group relative p-4 rounded-lg border-2 transition-all ${
//           isSelected
//             ? "border-blue-500 bg-blue-50"
//             : isDropTarget
//             ? "border-green-400 bg-green-50 border-dashed"
//             : "border-transparent hover:border-gray-200 hover:bg-gray-50"
//         } ${isDragging ? "opacity-50 transform scale-95" : ""}`}
//         onClick={onSelect}
//         draggable
//         onDragStart={onDragStart}
//         onDragOver={onDragOver}
//         onDragEnter={onDragEnter}
//         onDragLeave={onDragLeave}
//         onDrop={onDrop}
//       >
//         {/* Drag handle */}
//         <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
//           <div className="flex-shrink-0 cursor-grab active:cursor-grabbing">
//             <GripVertical className="w-4 h-4 text-gray-400" />
//           </div>
// =======
//   return (
//     <div
//       className={`group relative p-4 rounded-lg border-2 transition-all ${
//         isSelected 
//           ? 'border-blue-500 bg-blue-50' 
//           : isDropTarget
//           ? 'border-green-400 bg-green-50 border-dashed'
//           : 'border-transparent hover:border-gray-200 hover:bg-gray-50'
//       } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
//       onClick={onSelect}
//       draggable
//       onDragStart={onDragStart}
//       onDragOver={onDragOver}
//       onDragEnter={onDragEnter}
//       onDragLeave={onDragLeave}
//       onDrop={onDrop}
//     >
//       {/* Drag handle */}
//       <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
//         <div className="flex-shrink-0 cursor-grab active:cursor-grabbing">
//           {loggedIn && 
//           <GripVertical className="w-4 h-4 text-gray-400" />
//           }
// >>>>>>> deploy
//         </div>

// <<<<<<< Feat/dashboard-tab-ui
//         {/* Edit button */}
//         <div className="absolute top-2 right-2 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={handleEdit}
//             className="h-8 w-8 p-0 hover:bg-gray-100"
//           >
//             <Edit className="h-4 w-4 text-gray-500" />
//           </Button>
//           <Button
//             variant="ghost"
//             size="sm"
//             onClick={() => onDelete(block.id)}
//             className="h-8 w-8 p-0 hover:bg-gray-100"
//           >
//             <Trash2 className="h-4 w-4 text-gray-500" />
//           </Button>
//         </div>
// =======
//       {/* Edit button */}
//       <div className="absolute top-2 right-2 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
//         {loggedIn &&
//         <div>
//            <Button
//           variant="ghost"
//           size="sm"
//           onClick={handleEdit}
//           className="h-8 w-8 p-0 hover:bg-gray-100"
//         >
//           <Edit className="h-4 w-4 text-gray-500" />
//         </Button>
//         <Button
//           variant="ghost"
//           size="sm"
//           onClick={() => onDelete(block.id)}
//           className="h-8 w-8 p-0 hover:bg-gray-100"
//         >
//           <Trash2 className="h-4 w-4 text-gray-500" />
//         </Button>

//         </div> 
//       }
       
//       </div>
// >>>>>>> deploy

//         {/* Chart */}
//         <div className="min-h-[300px]">
//           {isLoading ? (
//             <div className="flex items-center justify-center h-[300px] bg-gray-50 rounded-lg">
//               <div className="flex flex-col items-center gap-3">
//                 <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
//                 <p className="text-sm text-gray-600">
//                   Loading GL account data...
//                 </p>
//               </div>
//             </div>
// <<<<<<< Feat/dashboard-tab-ui
//           ) : (
//             <GLAccountChartSection
//               {...getPreviewChartConfig()}
//               title={block.title}
//             />
//           )}
//         </div>

//         {/* Edit Sidebar */}
//         {renderSidebar()}
// =======
//           </div>
//         ) : !previewData || !previewData.dateRange ? (
//           <div className="flex items-center justify-center h-[300px] bg-gray-50 rounded-lg">
//             <div className="flex flex-col items-center gap-3">
//               <p className="text-sm text-gray-600">Initializing chart data...</p>
//             </div>
//           </div>
//         ) : (
//           <GLAccountChartSection
//             {...getPreviewChartConfig()}
//             title={block.title}
//           />
//         )}
// >>>>>>> deploy
//       </div>
//     );
//   } catch (error) {
//     console.error("Error rendering GLAccountChartBlockComponent:", error);

//     // Fallback render for board context
//     if (!onUpdate) {
//       return (
//         <div className="flex flex-col items-center justify-center h-full bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 p-4">
//           <div className="text-center text-gray-500">
//             <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
//             <h3 className="text-sm font-medium mb-1">
//               {block.title || "GL Account Chart"}
//             </h3>
//             <p className="text-xs">GL account analysis and trends</p>
//             <p className="text-xs mt-2 text-gray-400">
//               Configure in report editor for full functionality
//             </p>
//           </div>
//         </div>
//       );
//     }

//     // Error fallback for report context
//     return (
//       <div className="flex flex-col items-center justify-center h-full bg-red-50 rounded-lg border-2 border-dashed border-red-200 p-4">
//         <div className="text-center text-red-500">
//           <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
//           <h3 className="text-sm font-medium mb-1">Error Loading Chart</h3>
//           <p className="text-xs">Failed to load GL account chart</p>
//           <p className="text-xs mt-2 text-red-400">
//             Please check console for details
//           </p>
//         </div>
//       </div>
//     );
//   }
// }


