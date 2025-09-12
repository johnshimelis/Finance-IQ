import React, { useMemo } from 'react';
import { useAutoHeight } from '../../hooks/useAutoHeight';
import { Block } from '../../types/blocks';

interface AutoHeightBlockWrapperProps {
  block: Block;
  children: React.ReactNode;
  onHeightChange: (blockId: string, gridUnits: number) => void;
  rowHeight: number;
  marginY: number;
  enabled?: boolean;
  className?: string;
}

// Map block types to content types for auto-height
const getContentTypeFromBlockType = (blockType: string): 'text' | 'chart' | 'table' | 'media' | 'mixed' => {
  const chartTypes = ['revenueChart', 'cogsChart', 'expensesChart', 'glAccountChart', 'profitabilityGraph', 'classificationChart', 'pieChart', 'graph', 'kpiProfitabilityChart', 'kpiLiquidityChart', 'kpiEfficiencyChart', 'glRevenueVsExpensesChart'];
  const tableTypes = ['quarterlyTable', 'incomeStatement', 'balanceSheet', 'cashFlow', 'kpiResults', 'kpiProfitabilityTable', 'kpiLiquidityTable', 'kpiEfficiencyTable'];
  const mediaTypes = ['media', 'gridMedia'];
  const textTypes = ['text', 'executiveSummary', 'futureOutlook', 'banner', 'footer'];
  const mixedTypes = ['columnWrapper', 'metrics', 'groupedMetrics', 'financialAnalysis', 'glAccountComparison', 'glExpensesAnalysis'];

  if (chartTypes.includes(blockType)) return 'chart';
  if (tableTypes.includes(blockType)) return 'table';
  if (mediaTypes.includes(blockType)) return 'media';
  if (textTypes.includes(blockType)) return 'text';
  if (mixedTypes.includes(blockType)) return 'mixed';
  
  return 'mixed'; // Default fallback
};

export const AutoHeightBlockWrapper: React.FC<AutoHeightBlockWrapperProps> = ({
  block,
  children,
  onHeightChange,
  rowHeight = 100,
  marginY = 16,
  enabled = true,
  className = '',
}) => {
  const contentType = useMemo(() => getContentTypeFromBlockType(block.type), [block.type]);
  
  console.log(`[AutoHeightBlockWrapper] Rendering block ${block.id} (${block.type}) as ${contentType}`);
  console.log(`[AutoHeightBlockWrapper] About to call useAutoHeight for ${block.type}...`);
  
  // Block options for constraints (imported from blockOptions in BlockEditor)
  const blockOptions = useMemo(() => {
    const chartTypes = ['revenueChart', 'cogsChart', 'expensesChart', 'glAccountChart', 'profitabilityGraph', 'classificationChart', 'pieChart', 'graph', 'kpiProfitabilityChart', 'kpiLiquidityChart', 'kpiEfficiencyChart', 'glRevenueVsExpensesChart'];
    const tableTypes = ['quarterlyTable', 'incomeStatement', 'balanceSheet', 'cashFlow', 'kpiResults', 'kpiProfitabilityTable', 'kpiLiquidityTable', 'kpiEfficiencyTable'];
    
    if (chartTypes.includes(block.type)) {
      return { minHeight: 3, maxHeight: 12 };
    }
    if (tableTypes.includes(block.type)) {
      return { minHeight: 4, maxHeight: 18 };
    }
    if (block.type === 'columnWrapper') {
      return { minHeight: 4, maxHeight: 12 };
    }
    if (block.type === 'text' || block.type === 'executiveSummary') {
      return { minHeight: 1, maxHeight: 10 };
    }
    return { minHeight: 1, maxHeight: 20 };
  }, [block.type]);

  const { ref } = useAutoHeight(
    (gridUnits) => onHeightChange(block.id, gridUnits),
    {
      contentType,
      rowHeight,
      marginY,
      minHeight: blockOptions.minHeight,
      maxHeight: blockOptions.maxHeight,
      enabled,
    },
    [block.content, block.data, block.title, block.metrics, block.items, block.metricsToShow] // Re-measure when content changes
  );


  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};