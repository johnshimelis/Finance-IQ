import html2canvas from 'html2canvas';

/**
 * A minimal PDF export function that captures screenshots of the components
 * with enhanced styling and professional branding
 */
export const generateSimplePDF = async (
  chartRef: React.RefObject<HTMLDivElement | null>,
  tableRef: React.RefObject<HTMLDivElement | null>,
  title: string
): Promise<void> => {
  try {
    console.log("Starting enhanced PDF export");
    
    // Use dynamic import for jsPDF to isolate any issues
    const { default: jsPDF } = await import('jspdf');
    console.log("Successfully imported jsPDF");
    
    // Create PDF document with landscape orientation for better chart display
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    
    // PDF dimensions
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    // Define colors for branding
    const primaryColor = { r: 41, g: 128, b: 185 }; // Blue
    const secondaryColor = { r: 44, g: 62, b: 80 }; // Dark blue/gray
    const accentColor = { r: 26, g: 188, b: 156 }; // Teal
    const grayColor = { r: 189, g: 195, b: 199 }; // Light gray
    
    // Basic document setup
    const currentDate = new Date().toLocaleDateString();
    const timestamp = new Date().toLocaleTimeString();
    
    // Add header/banner to the PDF
    pdf.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b);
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
    pdf.setFillColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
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
    
    // Starting position for content
    let yPos = 48;
    let pageAdded = false;
    
    // Add decorative element
    pdf.setDrawColor(accentColor.r, accentColor.g, accentColor.b);
    pdf.setLineWidth(0.5);
    pdf.line(14, 42, pageWidth - 14, 42);
    
    // First try to capture the chart
    if (chartRef?.current) {
      try {
        console.log("Attempting to capture chart");
        const chartCanvas = await html2canvas(chartRef.current, {
          scale: 2, // Higher quality
          logging: false,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff'
        });
        
        const chartImgData = chartCanvas.toDataURL('image/png');
        const chartAspectRatio = chartCanvas.height / chartCanvas.width;
        const chartWidth = pageWidth - 28; // Margins on both sides
        const chartHeight = chartWidth * chartAspectRatio;
        
        // Add chart section header
        pdf.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b, 0.1); // Light blue background
        pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'F');
        pdf.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b);
        pdf.setLineWidth(0.2);
        pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'S');
        
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(255, 255, 255); // White text color
        pdf.setFontSize(11);
        pdf.text('Financial Metrics Visualization', 14, yPos);
        
        yPos += 8;
        
        // Add chart image with border
        pdf.setDrawColor(grayColor.r, grayColor.g, grayColor.b);
        pdf.setLineWidth(0.3);
        pdf.rect(13, yPos, chartWidth + 2, chartHeight + 2, 'S');
        
        pdf.addImage(chartImgData, 'PNG', 14, yPos + 1, chartWidth, chartHeight);
        yPos += chartHeight + 15;
        console.log("Chart captured successfully");
      } catch (error) {
        console.error('Error capturing chart in enhanced export:', error);
        pdf.setTextColor(255, 0, 0);
        pdf.text('Chart visualization not available', 14, yPos);
        yPos += 10;
      }
    }
    
    // Then try to capture the table
    if (tableRef?.current) {
      try {
        // Add section header with styled background
        pdf.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b, 0.1); // Light blue background
        pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'F');
        pdf.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b);
        pdf.setLineWidth(0.2);
        pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'S');
        
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(11);
        pdf.text('Detailed Financial Data', 14, yPos);
        
        yPos += 8;
        
        console.log("Attempting to capture table");
        const tableCanvas = await html2canvas(tableRef.current, {
          scale: 1.8, // Higher quality
          logging: false,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff'
        });
        
        const tableImgData = tableCanvas.toDataURL('image/png');
        const tableAspectRatio = tableCanvas.height / tableCanvas.width;
        const tableWidth = pageWidth - 28;
        const tableHeight = tableWidth * tableAspectRatio;
        
        // Check if we need a new page
        if (yPos + tableHeight > pageHeight - 24) {
          pdf.addPage();
          
          // Add header to new page
          pdf.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b);
          pdf.rect(0, 0, pageWidth, 15, 'F');
          
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(255, 255, 255);
          pdf.setFontSize(14);
          pdf.text('FinanceIQ', 14, 10);
          
          // Add title bar
          pdf.setFillColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
          pdf.rect(0, 15, pageWidth, 8, 'F');
          
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(9);
          pdf.text(title + ' (continued)', 14, 20);
          
          yPos = 30;
          pageAdded = true;
          
          // Add section header on new page
          pdf.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b, 0.1);
          pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'F');
          pdf.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b);
          pdf.setLineWidth(0.2);
          pdf.rect(10, yPos - 6, pageWidth - 20, 10, 'S');
          
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(255, 255, 255);
          pdf.setFontSize(11);
          pdf.text('Detailed Financial Data (continued)', 14, yPos);
          
          yPos += 8;
        }
        
        // Add table image with border
        pdf.setDrawColor(grayColor.r, grayColor.g, grayColor.b);
        pdf.setLineWidth(0.3);
        pdf.rect(13, yPos, tableWidth + 2, tableHeight + 2, 'S');
        
        pdf.addImage(tableImgData, 'PNG', 14, yPos + 1, tableWidth, tableHeight);
        console.log("Table captured successfully");
      } catch (error) {
        console.error('Error capturing table in enhanced export:', error);
        
        // If we already added a page but failed to add the table, 
        // add an error message on the new page
        if (pageAdded) {
          pdf.setTextColor(255, 0, 0);
          pdf.text('Data table visualization not available', 14, 30);
        } else {
          pdf.setTextColor(255, 0, 0);
          pdf.text('Data table visualization not available', 14, yPos);
        }
      }
    }
    
    // Add footer to all pages
    const pageCount = pdf.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i);
      
      // Add footer bar
      pdf.setFillColor(grayColor.r, grayColor.g, grayColor.b, 0.5);
      pdf.rect(0, pageHeight - 12, pageWidth, 12, 'F');
      
      // Add page info
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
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
    
    // Save the PDF with enhanced filename
    const cleanTitle = title.toLowerCase().replace(/\s+/g, '_');
    const dateForFilename = currentDate.replace(/\//g, '-');
    const filename = `financeiq_${cleanTitle}_${dateForFilename}.pdf`;
    pdf.save(filename);
    console.log(`Enhanced PDF saved as ${filename}`);
    
  } catch (error) {
    console.error('Fatal error in enhanced PDF export:', error);
    throw new Error(`Enhanced PDF export failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}; 