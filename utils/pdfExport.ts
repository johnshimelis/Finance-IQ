import html2canvas from 'html2canvas';
import { formatCurrency } from '@/lib/utils';

// Define interfaces for our data
interface DataPoint {
  date: string;
  value: number;
  month: number;
  year: number;
  shortDate: string;
  isYearly?: boolean;
}

interface MetricData {
  id: string;
  label: string;
  data: DataPoint[];
  color: string;
  currencyCode: string;
  chartType: string;
}

// Add matching styling to the primary PDF export function
// Define colors for branding
const BRAND_COLORS = {
  primary: { r: 41, g: 128, b: 185 }, // Blue
  secondary: { r: 44, g: 62, b: 80 }, // Dark blue/gray
  accent: { r: 26, g: 188, b: 156 }, // Teal
  gray: { r: 189, g: 195, b: 199 } // Light gray
};

// Add header and branding elements to the PDF
const addPdfBranding = (pdf: any, title: string, subtitle?: string) => {
  // PDF dimensions
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const currentDate = new Date().toLocaleDateString();
  const timestamp = new Date().toLocaleTimeString();
  
  // Add header/banner to the PDF
  pdf.setFillColor(BRAND_COLORS.primary.r, BRAND_COLORS.primary.g, BRAND_COLORS.primary.b);
  pdf.rect(0, 0, pageWidth, 24, 'F');
  
  // Add company logo/text
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(20);
  pdf.text('FinanceIQ', 14, 15);
  
  // Add slogan
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(10);
  pdf.text('Intelligent Financial Analytics', 54, 15);
  
  // Add title bar with accent color
  pdf.setFillColor(BRAND_COLORS.secondary.r, BRAND_COLORS.secondary.g, BRAND_COLORS.secondary.b);
  pdf.rect(0, 24, pageWidth, 12, 'F');
  
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(12);
  pdf.text(title, 14, 32);
  
  // Add date on the right side
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  const dateString = `Generated on ${currentDate} at ${timestamp}`;
  pdf.text(dateString, pageWidth - 14, 32, { align: 'right' });
  
  // Add decorative element
  pdf.setDrawColor(BRAND_COLORS.accent.r, BRAND_COLORS.accent.g, BRAND_COLORS.accent.b);
  pdf.setLineWidth(0.5);
  pdf.line(14, 42, pageWidth - 14, 42);
  
  return 48; // Return the yPos where content should start
};

// Add styled section header
const addSectionHeader = (pdf: any, title: string, yPos: number) => {
  const pageWidth = pdf.internal.pageSize.getWidth();
  
  // Add section header with styled background
  pdf.setFillColor(BRAND_COLORS.primary.r, BRAND_COLORS.primary.g, BRAND_COLORS.primary.b, 0.1);
  pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'F');
  pdf.setDrawColor(BRAND_COLORS.primary.r, BRAND_COLORS.primary.g, BRAND_COLORS.primary.b);
  pdf.setLineWidth(0.2);
  pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'S');
  
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(BRAND_COLORS.secondary.r, BRAND_COLORS.secondary.g, BRAND_COLORS.secondary.b);
  pdf.setFontSize(11);
  pdf.text(title, 14, yPos);
  
  return yPos + 8; // Return the updated yPos
};

// Add footer to all pages
const addFooters = (pdf: any, pageCount: number) => {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    
    // Add footer bar
    pdf.setFillColor(BRAND_COLORS.gray.r, BRAND_COLORS.gray.g, BRAND_COLORS.gray.b, 0.5);
    pdf.rect(0, pageHeight - 12, pageWidth, 12, 'F');
    
    // Add page info
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(BRAND_COLORS.secondary.r, BRAND_COLORS.secondary.g, BRAND_COLORS.secondary.b);
    pdf.text(
      `Page ${i} of ${pageCount} | FinanceIQ Analytics Dashboard Report`,
      pageWidth / 2, 
      pageHeight - 5,
      { align: 'center' }
    );
    
    // Add website/contact info
    pdf.text(
      'www.financeiq-analytics.com | support@financeiq-analytics.com',
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }
};

/**
 * Generates a PDF report containing the financial dashboard data and chart
 * This version uses dynamic imports to avoid TypeScript issues with jspdf-autotable
 */
export const generatePDF = async (
  metrics: MetricData[],
  chartRef: React.RefObject<HTMLDivElement | null>,
  tableRef: React.RefObject<HTMLDivElement | null>,
  title: string,
  subtitle?: string
): Promise<void> => {
  try {
    console.log("Starting primary PDF export with enhanced styling");
    
    // Dynamically import jspdf to avoid TypeScript declaration issues
    const jspdfModule = await import('jspdf');
    const jsPDF = jspdfModule.default;
    
    // Also import the autotable plugin
    await import('jspdf-autotable');

    // Create new PDF document - A4 landscape for better chart visibility
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    
    // Add branding and get starting Y position
    let yPos = addPdfBranding(pdf, title, subtitle);
    
    // Capture chart as image if reference is provided
    if (chartRef && chartRef.current) {
      try {
        // Add chart section header
        yPos = addSectionHeader(pdf, 'Financial Metrics Visualization', yPos);
        
        // Use html2canvas to capture the chart as an image
        const canvas = await html2canvas(chartRef.current, {
          scale: 2, // Higher scale for better quality
          logging: false,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff'
        });
        
        // Add the chart image to the PDF
        const chartImgData = canvas.toDataURL('image/png');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const chartAspectRatio = canvas.height / canvas.width;
        
        // Calculate chart dimensions to fit the page width with margins
        const chartWidth = pdfWidth - 28; // 14mm margin on each side
        const chartHeight = chartWidth * chartAspectRatio;
        
        // Add border around chart
        pdf.setDrawColor(BRAND_COLORS.gray.r, BRAND_COLORS.gray.g, BRAND_COLORS.gray.b);
        pdf.setLineWidth(0.3);
        pdf.rect(13, yPos, chartWidth + 2, chartHeight + 2, 'S');
        
        // Add the chart image
        pdf.addImage(chartImgData, 'PNG', 14, yPos + 1, chartWidth, chartHeight);
        
        // Update yPos for subsequent content
        yPos += chartHeight + 15;
      } catch (error) {
        console.error('Error capturing chart:', error);
        // Add error message in the PDF
        pdf.setTextColor(255, 0, 0);
        pdf.text('Error capturing chart visualization', 14, yPos);
        yPos += 10;
      }
    }
    
    // Add a section header for the data table
    yPos = addSectionHeader(pdf, 'Detailed Financial Data', yPos);
    
    // Prepare table data from metrics
    const tableHeaders = ['Period', ...metrics.map(m => m.label)];
    
    // Get all unique dates
    const allDates = new Set<string>();
    metrics.forEach(metric => {
      metric.data.forEach(point => {
        if (!point.isYearly) { // Skip yearly summary points
          allDates.add(point.date);
        }
      });
    });
    
    // Sort dates chronologically
    const sortedDates = Array.from(allDates).sort((a, b) => {
      const dateA = new Date(a.replace('Jan', 'January').replace('Feb', 'February').replace('Mar', 'March')
                              .replace('Apr', 'April').replace('May', 'May').replace('Jun', 'June')
                              .replace('Jul', 'July').replace('Aug', 'August').replace('Sep', 'September')
                              .replace('Oct', 'October').replace('Nov', 'November').replace('Dec', 'December'));
      const dateB = new Date(b.replace('Jan', 'January').replace('Feb', 'February').replace('Mar', 'March')
                              .replace('Apr', 'April').replace('May', 'May').replace('Jun', 'June')
                              .replace('Jul', 'July').replace('Aug', 'August').replace('Sep', 'September')
                              .replace('Oct', 'October').replace('Nov', 'November').replace('Dec', 'December'));
      return dateA.getTime() - dateB.getTime();
    });
    
    // Format value based on metric type
    const formatValue = (value: number, currencyCode: string): string => {
      if (currencyCode === 'days') {
        return `${value.toFixed(1)}`;
      } else if (currencyCode === '%') {
        return `${value.toFixed(2)}%`;
      } else {
        return currencyCode === 'USD' ? 
          formatCurrency(value, 'USD') : 
          value.toLocaleString();
      }
    };
    
    // Create table rows
    const tableRows = sortedDates.map(date => {
      const row = [date];
      
      metrics.forEach(metric => {
        const dataPoint = metric.data.find(d => d.date === date);
        row.push(dataPoint ? formatValue(dataPoint.value, metric.currencyCode) : '-');
      });
      
      return row;
    });
    
    // Customize table styling for better appearance
    (pdf as any).autoTable({
      head: [tableHeaders],
      body: tableRows,
      startY: yPos,
      theme: 'grid',
      headStyles: {
        fillColor: [BRAND_COLORS.primary.r, BRAND_COLORS.primary.g, BRAND_COLORS.primary.b],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center'
      },
      alternateRowStyles: {
        fillColor: [240, 240, 240]
      },
      columnStyles: {
        0: { fontStyle: 'bold' } // Period column styling
      },
      margin: { left: 14, right: 14 },
      styles: {
        fontSize: 8,
        cellPadding: 3,
        lineColor: [200, 200, 200]
      }
    });
    
    // Get the final Y position after adding the table
    const finalY = (pdf as any).lastAutoTable?.finalY || (yPos + 50);
    
    // Add legend for the metrics with styled header
    yPos = finalY + 10;
    yPos = addSectionHeader(pdf, 'Legend', yPos);
    
    let legendX = 14;
    let legendY = yPos + 5;
    
    metrics.forEach((metric, index) => {
      // Create colored square for the legend
      const color = hexToRGB(metric.color);
      pdf.setFillColor(color.r, color.g, color.b);
      pdf.rect(legendX, legendY, 3, 3, 'F');
      
      // Add metric name
      pdf.setTextColor(BRAND_COLORS.secondary.r, BRAND_COLORS.secondary.g, BRAND_COLORS.secondary.b);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${metric.label} (${metric.chartType})`, legendX + 5, legendY + 2.5);
      
      // Move to next position
      legendX += 60;
      
      // Move to next line if needed
      if ((index + 1) % 4 === 0) {
        legendX = 14;
        legendY += 8;
      }
    });
    
    // Add footers to all pages
    addFooters(pdf, pdf.getNumberOfPages());
    
    // Save the PDF with enhanced filename
    const cleanTitle = title.toLowerCase().replace(/\s+/g, '_');
    const dateForFilename = new Date().toLocaleDateString().replace(/\//g, '-');
    const filename = `financeiq_${cleanTitle}_${dateForFilename}.pdf`;
    pdf.save(filename);
    console.log(`Enhanced PDF saved as ${filename}`);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
};

// Helper function to convert hex color to RGB
const hexToRGB = (hex: string) => {
  let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}; 