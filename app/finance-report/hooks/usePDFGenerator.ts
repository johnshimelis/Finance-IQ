  import { useState, useCallback } from 'react';
  import { generatePDF, Block } from '@/app/finance-report/utils/pdfGenerator';

  export interface PDFGeneratorOptions {
    companyName?: string;
    reportTitle?: string;
    reportSubtitle?: string;
    reportDate?: string;
    useHeaderPage?: boolean;
  }

  export function usePDFGenerator(
    /** widened to `HTMLElement | null` */
    elementRef: React.RefObject<HTMLElement | null>,
    blocks: Block[],
    selectedPeriod: string,
    options?: PDFGeneratorOptions
  ) {
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGeneratePDF = useCallback(async () => {
      const root = elementRef.current;
      if (!root) {
        console.error('No element reference found for PDF generation');
        return;
      }
      setIsGenerating(true);
      try {
        console.log('========================================');
        console.log('🚀 [PDF GENERATOR v2.0] Starting PDF generation...');
        console.log('📍 Using file: @/app/finance-report/utils/pdfGenerator');
        console.log('⏰ Timestamp:', new Date().toISOString());
        console.log('========================================');
        console.log('Element ref:', elementRef.current);
        console.log('Blocks:', blocks);
        console.log('Block IDs:', blocks.map(b => b.id));
        console.log('Block types:', blocks.map(b => b.type));
        console.log('Selected period:', selectedPeriod);
        
        // Force import to ensure we're using the latest version
        const { generatePDF: generatePDFLatest } = await import('@/app/finance-report/utils/pdfGenerator');
        
        await generatePDFLatest({
          elementRef,
          blocks,
          filename: `Report_${selectedPeriod}.pdf`,
          companyName: options?.companyName || 'Your Company',
          reportTitle: options?.reportTitle || 'Financial Report',
          reportSubtitle: options?.reportSubtitle,
          reportDate: options?.reportDate,
          useHeaderPage: options?.useHeaderPage,
        });
        
        console.log('✅ [PDF GENERATOR v2.0] PDF generation completed successfully');
      } catch (err) {
        console.error('❌ [PDF GENERATOR v2.0] PDF generation error:', err);
        // You could add a toast notification here
        alert(`PDF generation failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      } finally {
        setIsGenerating(false);
      }
    }, [elementRef, blocks, selectedPeriod, options]);

    return { handleGeneratePDF, isGenerating };
  }
