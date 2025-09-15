import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface Block {
  id: string;
  type: string;
  // …any other fields, but we only need id & type here
}

export interface GeneratePDFOptions {
  elementRef: React.RefObject<HTMLElement | null>;
  blocks: Block[];
  filename?: string;
  // New parameters for header page
  companyName?: string;
  reportTitle?: string;
  reportSubtitle?: string;
  reportDate?: string;
  // New: allow disabling programmatic header page
  useHeaderPage?: boolean;
}

// Helper function to safely add images to PDF
function safeAddImage(pdf: jsPDF, imgData: string, format: string, x: number, y: number, width: number, height: number): boolean {
  try {
    // Validate the image data
    if (!imgData || imgData === 'data:,' || imgData.length < 100) {
      console.warn('Invalid image data detected, skipping image');
      return false;
    }

    if (width <= 0 || height <= 0) {
      console.warn(`Invalid dimensions: ${width}x${height}, skipping image`);
      return false;
    }

    // Determine the actual format from the data URL
    let actualFormat = format;
    if (imgData.startsWith('data:image/jpeg')) {
      actualFormat = 'JPEG';
    } else if (imgData.startsWith('data:image/png')) {
      actualFormat = 'PNG';
    } else if (imgData.startsWith('data:image/webp')) {
      actualFormat = 'WEBP';
    }

    // Ensure the format is supported by jsPDF
    const supportedFormats = ['JPEG', 'PNG'];
    if (!supportedFormats.includes(actualFormat.toUpperCase())) {
      console.warn(`Unsupported image format: ${actualFormat}, converting to PNG`);
      actualFormat = 'PNG';
    }

    // Try to add the image with the detected format
    pdf.addImage(imgData, actualFormat, x, y, width, height);
    return true;
  } catch (error) {
    console.error('Error adding image to PDF:', error);

    // Fallback: try to convert to a different format or skip
    try {
      if (format === 'PNG') {
        // Try JPEG as fallback
        pdf.addImage(imgData, 'JPEG', x, y, width, height);
        return true;
      } else if (format === 'JPEG') {
        // Try PNG as fallback
        pdf.addImage(imgData, 'PNG', x, y, width, height);
        return true;
      }
    } catch (fallbackError) {
      console.error('Fallback image format also failed:', fallbackError);
    }

    return false;
  }
}

// Helper function to wait for element to have proper dimensions
async function waitForElementDimensions(element: HTMLElement, maxWaitTime: number = 5000): Promise<boolean> {
  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitTime) {
    const rect = element.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(element);

    // Check if element has reasonable dimensions
    if (rect.width > 10 && rect.height > 10 &&
      computedStyle.display !== 'none' &&
      computedStyle.visibility !== 'hidden' &&
      computedStyle.opacity !== '0') {
      return true;
    }

    // Wait a bit before checking again
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.warn(`Element ${element.getAttribute('data-block-id') || 'unknown'} did not get proper dimensions within ${maxWaitTime}ms`);
  return false;
}

// Helper function to check if element has meaningful content
function hasMeaningfulContent(element: HTMLElement): boolean {
  // Check if element has text content
  if (element.textContent && element.textContent.trim().length > 0) {
    return true;
  }

  // Check if element has child elements
  if (element.children.length > 0) {
    return true;
  }

  // Check if element has images
  if (element.querySelector('img')) {
    return true;
  }

  // Check if element has charts
  if (element.querySelector('.recharts-wrapper, .recharts-surface, svg')) {
    return true;
  }

  // Check if element has tables
  if (element.querySelector('table')) {
    return true;
  }

  return false;
}

// Helper function to restore element styles
function restoreElementStyles(element: HTMLElement): void {
  if ((element as any)._originalStyles) {
    const originalStyles = (element as any)._originalStyles;
    element.style.display = originalStyles.display;
    element.style.visibility = originalStyles.visibility;
    element.style.opacity = originalStyles.opacity;
    element.style.position = originalStyles.position;
    element.style.width = originalStyles.width;
    element.style.height = originalStyles.height;
    element.style.minWidth = originalStyles.minWidth;
    element.style.minHeight = originalStyles.minHeight;
    delete (element as any)._originalStyles;
  }
}

// Helper function to create a fallback canvas with error handling
async function createSafeCanvas(element: HTMLElement): Promise<HTMLCanvasElement | null> {
  try {
    // First, wait for the element to have proper dimensions
    const hasDimensions = await waitForElementDimensions(element);
    if (!hasDimensions) {
      console.warn(`Element ${element.getAttribute('data-block-id') || 'unknown'} has no dimensions, cannot create canvas`);

      // Check if element has meaningful content despite no dimensions
      if (hasMeaningfulContent(element)) {
        console.log(`Element has content but no dimensions, attempting to force size...`);
        // Force minimum dimensions and try again
        element.style.width = '100px';
        element.style.height = '100px';
        element.style.minWidth = '100px';
        element.style.minHeight = '100px';

        // Wait a bit and check again
        await new Promise(resolve => setTimeout(resolve, 200));
        const retryDimensions = await waitForElementDimensions(element, 2000);
        if (!retryDimensions) {
          console.warn(`Element still has no dimensions after forcing size, skipping`);
          restoreElementStyles(element);
          return null;
        }
      } else {
        console.warn(`Element has no content and no dimensions, skipping`);
        restoreElementStyles(element);
        return null;
      }
    }

    // Check if element contains charts (Recharts components)
    const hasCharts = element.querySelector('.recharts-wrapper, .recharts-surface, svg');

    const isInGridLayout = element.closest('.react-grid-layout') !== null;

    if (hasCharts || isInGridLayout) {
      const waitReason = hasCharts ? 'Charts detected' : 'React Grid Layout detected';
      await new Promise(resolve => setTimeout(resolve, 2000)); // Increased wait time for charts/grid

      // Check dimensions again after waiting
      const hasDimensionsAfterWait = await waitForElementDimensions(element, 3000);
      if (!hasDimensionsAfterWait) {
        console.warn(`Element ${element.getAttribute('data-block-id') || 'unknown'} still has no dimensions after waiting for charts`);
        restoreElementStyles(element);
        return null;
      }
    }

    // Get final dimensions before creating canvas
    const finalRect = element.getBoundingClientRect();
    console.log(`Creating canvas for element ${element.getAttribute('data-block-id') || 'unknown'} with dimensions:`, {
      width: finalRect.width,
      height: finalRect.height
    });

    // Ensure minimum dimensions for html2canvas
    const minWidth = Math.max(finalRect.width, 100);
    const minHeight = Math.max(finalRect.height, 100);

    // If element has zero dimensions, try to force a minimum size
    if (finalRect.width === 0 || finalRect.height === 0) {
      console.warn(`Element has zero dimensions, forcing minimum size: ${minWidth}x${minHeight}`);
      element.style.width = `${minWidth}px`;
      element.style.height = `${minHeight}px`;
      element.style.minWidth = `${minWidth}px`;
      element.style.minHeight = `${minHeight}px`;

      // Wait a bit for the size change to take effect
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const canvas = await html2canvas(element, {
      scale: 1, // Reduce scale to avoid memory issues
      useCORS: true,
      allowTaint: true,
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
      backgroundColor: '#ffffff', // Ensure white background
      logging: false, // Disable logging for production
      imageTimeout: 15000, // 15 second timeout for images
      // Additional options for better chart rendering
      removeContainer: true,
      foreignObjectRendering: false, // Disable for better compatibility
      // Force dimensions if needed
      width: minWidth,
      height: minHeight,
    });

    // Validate canvas dimensions
    if (canvas.width === 0 || canvas.height === 0) {
      console.warn(`Canvas created with zero dimensions for element ${element.getAttribute('data-block-id') || 'unknown'}`);

      // Try to create a fallback canvas with minimum dimensions
      const fallbackCanvas = document.createElement('canvas');
      fallbackCanvas.width = 100;
      fallbackCanvas.height = 100;

      const ctx = fallbackCanvas.getContext('2d');
      if (ctx) {
        // Fill with white background and add placeholder text
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 100, 100);
        ctx.fillStyle = '#666666';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Content', 50, 50);

        console.log('Created fallback canvas for zero-dimension element');
        restoreElementStyles(element);
        return fallbackCanvas;
      }

      restoreElementStyles(element);
      return null;
    }

    // Restore original styles after successful canvas creation
    restoreElementStyles(element);
    return canvas;
  } catch (error) {
    console.error('Error creating canvas:', error);
    // Always restore styles on error
    restoreElementStyles(element);
    return null;
  }
}

// Helper function to validate and clean canvas data
function validateCanvasData(canvas: HTMLCanvasElement): string | null {
  try {
    // Check if canvas has valid dimensions
    if (canvas.width === 0 || canvas.height === 0) {
      console.warn('Canvas has zero dimensions, cannot validate');
      return null;
    }

    // Check if canvas has content
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Could not get 2D context from canvas');
      return null;
    }

    // Safely get image data with error handling
    let imageData: ImageData;
    try {
      imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (getImageDataError) {
      console.warn('Failed to get image data from canvas:', getImageDataError);
      // Try to create a fallback canvas with minimum dimensions
      return createFallbackCanvasData(canvas);
    }

    const data = imageData.data;

    // Check if canvas is completely transparent/empty
    let hasContent = false;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) { // Alpha channel > 0
        hasContent = true;
        break;
      }
    }

    if (!hasContent) {
      console.warn('Canvas appears to be empty, skipping');
      return null;
    }

    // Convert to PNG with error handling
    try {
      // Try PNG first
      const dataUrl = canvas.toDataURL('image/png', 0.9);

      // Validate the data URL
      if (dataUrl && dataUrl !== 'data:,' && dataUrl.length > 100) {
        return dataUrl;
      }

      // Fallback to JPEG if PNG fails
      console.log('PNG conversion failed, trying JPEG...');
      const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9);

      if (jpegDataUrl && jpegDataUrl !== 'data:,' && jpegDataUrl.length > 100) {
        return jpegDataUrl;
      }

      console.warn('Both PNG and JPEG conversions failed');
      return null;
    } catch (error) {
      console.error('Error converting canvas to data URL:', error);
      return null;
    }
  } catch (error) {
    console.error('Error validating canvas data:', error);
    return null;
  }
}

// Helper function to create fallback canvas data when getImageData fails
function createFallbackCanvasData(canvas: HTMLCanvasElement): string | null {
  try {
    console.log('Creating fallback canvas data...');

    // Create a new canvas with minimum dimensions
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = Math.max(canvas.width, 100);
    fallbackCanvas.height = Math.max(canvas.height, 100);

    const ctx = fallbackCanvas.getContext('2d');
    if (!ctx) return null;

    // Fill with white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, fallbackCanvas.width, fallbackCanvas.height);

    // Add a placeholder text
    ctx.fillStyle = '#666666';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Content could not be captured', fallbackCanvas.width / 2, fallbackCanvas.height / 2);

    // Convert to data URL
    try {
      return fallbackCanvas.toDataURL('image/png', 0.9);
    } catch (error) {
      console.error('Failed to create fallback canvas data URL:', error);
      return null;
    }
  } catch (error) {
    console.error('Error creating fallback canvas data:', error);
    return null;
  }
}

// Helper function to add text fallback when image fails
function addTextFallback(pdf: jsPDF, text: string, x: number, y: number, maxWidth: number): number {
  try {
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 100, 100);

    // Simple text wrapping
    const words = text.split(' ');
    let line = '';
    let currentY = y;
    const lineHeight = 14;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      const testWidth = pdf.getTextWidth(testLine);

      if (testWidth > maxWidth && i > 0) {
        pdf.text(line, x, currentY);
        line = words[i] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }

    // Add the last line
    if (line.trim()) {
      pdf.text(line.trim(), x, currentY);
      currentY += lineHeight;
    }

    return Math.max(currentY - y, 20); // Return height used, minimum 20
  } catch (error) {
    console.error('Error adding text fallback:', error);
    return 20; // Return minimum height
  }
}

// Function to create a professional header page
function createHeaderPage(
  pdf: jsPDF,
  companyName: string,
  reportTitle: string,
  reportSubtitle?: string,
  reportDate?: string
) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Add company logo placeholder (you can replace this with actual logo later)
  const logoSize = 60;
  const logoX = (pageWidth - logoSize) / 2;
  const logoY = pageHeight * 0.2;

  // Draw a simple logo placeholder (circle with company initial)
  pdf.setFillColor(59, 130, 246); // Blue color
  pdf.circle(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 'F');

  // Add company initial in the circle
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(32);
  pdf.setFont('helvetica', 'bold');
  const initial = companyName.charAt(0).toUpperCase();
  const initialWidth = pdf.getTextWidth(initial);
  pdf.text(initial, logoX + logoSize / 2 - initialWidth / 2, logoY + logoSize / 2 + 8);

  // Company name
  pdf.setTextColor(0, 0, 0);
  pdf.setFontSize(24);
  pdf.setFont('helvetica', 'bold');
  const companyWidth = pdf.getTextWidth(companyName);
  pdf.text(companyName, (pageWidth - companyWidth) / 2, logoY + logoSize + 40);

  // Horizontal line
  pdf.setLineWidth(2);
  pdf.setDrawColor(59, 130, 246);
  const lineY = logoY + logoSize + 60;
  pdf.line(pageWidth * 0.2, lineY, pageWidth * 0.8, lineY);

  // Report title
  pdf.setFontSize(28);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  const titleWidth = pdf.getTextWidth(reportTitle);
  pdf.text(reportTitle, (pageWidth - titleWidth) / 2, lineY + 50);

  // Report subtitle (if provided)
  if (reportSubtitle) {
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 100, 100);
    const subtitleWidth = pdf.getTextWidth(reportSubtitle);
    pdf.text(reportSubtitle, (pageWidth - subtitleWidth) / 2, lineY + 80);
  }

  // Report date
  const dateText = reportDate || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(120, 120, 120);
  const dateWidth = pdf.getTextWidth(dateText);
  pdf.text(dateText, (pageWidth - dateWidth) / 2, pageHeight * 0.8);

  // Footer text
  const footerText = 'Generated by FinanceIQ';
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'italic');
  pdf.setTextColor(150, 150, 150);
  const footerWidth = pdf.getTextWidth(footerText);
  pdf.text(footerText, (pageWidth - footerWidth) / 2, pageHeight * 0.9);
}

function getComputedBackground(el: HTMLElement): { color?: string; imageUrl?: string } {
  const transparent = 'rgba(0, 0, 0, 0)';
  let node: HTMLElement | null = el;
  while (node) {
    const style = window.getComputedStyle(node);
    const bgImage = style.backgroundImage;
    const bgColor = style.backgroundColor;
    if (bgImage && bgImage !== 'none') {
      const match = bgImage.match(/^url\(["']?(.*?)["']?\)$/);
      if (match && match[1]) return { color: bgColor !== transparent ? bgColor : undefined, imageUrl: match[1] };
      return { color: bgColor !== transparent ? bgColor : undefined };
    }
    if (bgColor && bgColor !== transparent) {
      return { color: bgColor };
    }
    node = node.parentElement;
  }
  return {};
}

export async function generatePDF({
  elementRef,
  blocks,
  filename = 'report.pdf',
  companyName = 'Your Company',
  reportTitle = 'Financial Report',
  reportSubtitle,
  reportDate,
  useHeaderPage = true,
}: GeneratePDFOptions): Promise<void> {
  const originalRoot = elementRef.current;
  if (!originalRoot) throw new Error('No element found to generate PDF from.');

  // 1. Create a clone of the report container
  const root = originalRoot.cloneNode(true) as HTMLElement;
  root.id = 'pdf-clone-root'; // Give it a unique ID

  // Create a container for the clone that will be positioned off-screen
  const cloneContainer = document.createElement('div');
  cloneContainer.style.position = 'absolute';
  cloneContainer.style.left = '-9999px';
  cloneContainer.style.top = '0';
  cloneContainer.appendChild(root);

  document.body.appendChild(cloneContainer);

  const pdfCaptureStyles = document.createElement('style');
  pdfCaptureStyles.id = 'pdf-capture-styles';

  try {
    // Validate blocks array
    if (!blocks || !Array.isArray(blocks) || blocks.length === 0) {
      console.warn('No blocks provided or blocks array is empty, creating minimal PDF');
      const fallbackPdf = new jsPDF({ unit: 'pt', format: 'a4' });
      fallbackPdf.setFontSize(16);
      fallbackPdf.setFont('helvetica', 'bold');
      fallbackPdf.setTextColor(0, 0, 0);
      fallbackPdf.text('Financial Report', 40, 40);
      fallbackPdf.setFontSize(12);
      fallbackPdf.setFont('helvetica', 'normal');
      fallbackPdf.setTextColor(100, 100, 100);
      fallbackPdf.text('No report blocks found. Please ensure your report has content.', 40, 80);
      fallbackPdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 40, 120);
      fallbackPdf.save(filename);
      return;
    }

    // Apply capture mode styles to the clone
    root.classList.add('pdf-generation');
    root.style.fontSize = '18px'; // Increased base font size for better readability

    pdfCaptureStyles.textContent = `
      .pdf-generation .react-grid-layout {
        position: static !important;
        width: 100% !important;
        min-width: 100% !important;
      }
      .pdf-generation .react-grid-item {
        position: static !important;
        transform: none !important;
        transition: none !important;
        margin-bottom: 20px !important;
        display: block !important;
        width: 100% !important;
      }
      .pdf-generation .react-grid-item > .react-resizable-handle {
        display: none !important;
      }
      .pdf-generation .react-grid-item::before,
      .pdf-generation .react-grid-item::after {
        display: none !important;
      }
      .pdf-generation * {
        visibility: visible !important;
        opacity: 1 !important;
      }
      .pdf-generation .hidden {
        display: block !important;
      }
      .pdf-generation .future-outlook-content {
        width: 100% !important;
      }
      .pdf-generation .report-section,
      .pdf-generation .report-section > * {
        width: 100% !important;
        box-sizing: border-box !important;
      }
      .pdf-generation .report-section .w-full {
        width: 100% !important;
      }
      .pdf-generation [data-block-id] {
          width: 100% !important;
          min-width: 100% !important;
          max-width: 100% !important;
        }
        .pdf-generation [data-block-id] .w-full,
        .pdf-generation [data-block-id] > *,
        .pdf-generation [data-block-id] .flex-1,
        .pdf-generation [data-block-id] .editable-card,
        .pdf-generation [data-block-id] table {
          width: 100% !important;
          max-width: 100% !important;
        }
        .pdf-generation .overflow-x-auto {
            width: 100% !important;
          }
          .pdf-generation [data-block-id] .mb-4 {
            width: 100% !important;
          }
          .pdf-generation table.text-sm {
            font-size: 16px !important;
          }
          .pdf-generation h1 {
            font-size: 32px !important;
          }
          .pdf-generation h2 {
            font-size: 28px !important;
          }
          .pdf-generation h3 {
            font-size: 24px !important;
          }
          .pdf-generation h4 {
            font-size: 20px !important;
          }
          .pdf-generation p, .pdf-generation div, .pdf-generation span {
            font-size: 16px !important;
            line-height: 1.5 !important;
          }
          .pdf-generation .text-xs {
            font-size: 14px !important;
          }
          .pdf-generation .text-sm {
            font-size: 16px !important;
          }
          .pdf-generation .text-base {
            font-size: 18px !important;
          }
          .pdf-generation .text-lg {
            font-size: 20px !important;
          }
          .pdf-generation .text-xl {
            font-size: 24px !important;
          }
          .pdf-generation .text-2xl {
            font-size: 28px !important;
          }
          .pdf-generation .text-3xl {
            font-size: 32px !important;
          }
          
          .pdf-generation .group\/editable {
            display: block !important;
            width: 100% !important;
          }
          .pdf-generation .overflow-x-auto table {
            min-width: 600px !important;
            width: 100% !important;
          }
          .pdf-generation [data-block-id] {
            width: 100% !important;
          }
          .pdf-generation .mb-4.overflow-x-auto {
            width: 100% !important;
            min-width: 700px !important;
          }
    `;
    document.head.appendChild(pdfCaptureStyles);

    // Force re-render for the clone
    await new Promise(resolve => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });

    // Force multiple layout recalculations to ensure React Grid Layout is done
    root.offsetHeight; // Trigger reflow
    await new Promise(resolve => setTimeout(resolve, 500));
    root.offsetHeight; // Trigger reflow again

    // Wait for any CSS transitions to complete (React Grid Layout animations)
    const gridContainer = root.querySelector('.react-grid-layout');
    if (gridContainer) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Wait for any loading states to complete
    const loadingElements = root.querySelectorAll('[data-loading="true"], .loading, .spinner, .skeleton');
    if (loadingElements.length > 0) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    const gridLayout = root.querySelector('.react-grid-layout');
    const elements: HTMLElement[] = [];
    const foundElementsDebug: { blockId: string; found: boolean; rect?: DOMRect; visible?: boolean }[] = [];

    for (const block of blocks) {
      const el = root.querySelector<HTMLElement>(`[data-block-id="${block.id}"]`);
      if (el) {
        const rect = el.getBoundingClientRect();
        const visible = rect.width > 0 && rect.height > 0;
        elements.push(el);
        foundElementsDebug.push({ blockId: block.id, found: true, rect, visible });
      } else {
        foundElementsDebug.push({ blockId: block.id, found: false });
        console.warn(`No element found for block ${block.id}`);
      }
    }


    if (elements.length < blocks.length) {
      const missingBlocks = blocks.filter(block =>
        !elements.some(el => el.getAttribute('data-block-id') === block.id)
      );
      console.warn('Missing block elements:', missingBlocks.map(b => ({ id: b.id, type: b.type })));
    }

    if (elements.length === 0) {
      root.classList.remove('pdf-generation');
      console.warn('No elements found to render, creating fallback PDF');
      const fallbackPdf = new jsPDF({ unit: 'pt', format: 'a4' });
      fallbackPdf.setFontSize(16);
      fallbackPdf.setFont('helvetica', 'bold');
      fallbackPdf.setTextColor(0, 0, 0);
      fallbackPdf.text('Financial Report', 40, 40);
      fallbackPdf.setFontSize(12);
      fallbackPdf.setFont('helvetica', 'normal');
      fallbackPdf.setTextColor(100, 100, 100);
      fallbackPdf.text('No report content found. Please ensure all blocks have data-block-id attributes.', 40, 80);
      fallbackPdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 40, 120);
      fallbackPdf.save(filename);
      return; // Return instead of throwing error to avoid fallback PDF creation
    }

    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    // Reduced margin to ~10mm for better space utilization
    const margin = Math.round((10 / 25.4) * 72); // ≈ 28pt
    const availableHeight = pageHeight - margin * 2;

    if (useHeaderPage) {
      createHeaderPage(pdf, companyName, reportTitle, reportSubtitle, reportDate);
      pdf.addPage();
    }

    // Get background color from the first element to apply consistently across all pages
    let pageBackgroundColor: string | undefined;
    let pageBackgroundImageUrl: string | undefined;
    if (elements.length > 0) {
      const firstElement = elements[0];
      const { color, imageUrl } = getComputedBackground(firstElement);
      pageBackgroundColor = color;
      pageBackgroundImageUrl = imageUrl;
    }

    // Apply background to first page if not using header page
    if (!useHeaderPage && pageBackgroundColor) {
      const [r, g, b] = (function parseColor(c: string): [number, number, number] {
        if (c.startsWith('rgb')) {
          const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
          if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
        }
        if (c.startsWith('#')) {
          const hex = c.replace('#', '');
          const bigint = parseInt(hex.length === 3 ? hex.split('').map(h => h + h).join('') : hex, 16);
          return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
        }
        return [255, 255, 255];
      })(pageBackgroundColor);
      pdf.setFillColor(r, g, b);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    }

    let cursorY = margin;
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const blockId = el.getAttribute('data-block-id');
      const block = blocks.find(b => b.id === blockId);
      const isTitle = blockId === 'title-section';

      // Check if this is a page break element
      const isPageBreak = el.hasAttribute('data-page-break') || block?.type === 'pageBreak';

      if (isPageBreak) {
        // Force a page break by adding a new page
        try {
          pdf.addPage();

          // Apply background color to new page
          if (pageBackgroundColor) {
            const [r, g, b] = (function parseColor(c: string): [number, number, number] {
              if (c.startsWith('rgb')) {
                const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
                if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
              }
              if (c.startsWith('#')) {
                const hex = c.replace('#', '');
                const bigint = parseInt(hex.length === 3 ? hex.split('').map(h => h + h).join('') : hex, 16);
                return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
              }
              return [255, 255, 255];
            })(pageBackgroundColor);
            pdf.setFillColor(r, g, b);
            pdf.rect(0, 0, pageWidth, pageHeight, 'F');
          }

          cursorY = margin;

          // Add a visual indicator for the page break if there's a label
          if (block?.type === 'pageBreak' && (block as any).label) {
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'italic');
            pdf.setTextColor(150, 150, 150);
            pdf.text((block as any).label, margin, cursorY);
            cursorY += 20;
          }

          console.log(`Added page break for block ${blockId}`);
          continue; // Skip processing this element as it's just a page break
        } catch (pageError) {
          console.warn(`Failed to add page break for block ${blockId}:`, pageError);
          // Continue processing normally if page break fails
        }
      }

      if (!useHeaderPage && i === 0 && isTitle) {
        // 1) Paint page background color/image
        const { color, imageUrl } = getComputedBackground(el);
        if (color) {
          const [r, g, b] = (function parseColor(c: string): [number, number, number] {
            if (c.startsWith('rgb')) {
              const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
              if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
            }
            if (c.startsWith('#')) {
              const hex = c.replace('#', '');
              const bigint = parseInt(hex.length === 3 ? hex.split('').map(h => h + h).join('') : hex, 16);
              return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
            }
            return [255, 255, 255];
          })(color);
          pdf.setFillColor(r, g, b);
          pdf.rect(0, 0, pageWidth, pageHeight, 'F');
        }
        if (imageUrl) {
          try {
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
              const image = new Image();
              image.crossOrigin = 'anonymous';
              image.onload = () => resolve(image);
              image.onerror = reject;
              image.src = imageUrl;
            });
            const canvasBg = document.createElement('canvas');
            canvasBg.width = pageWidth;
            canvasBg.height = pageHeight;
            const ctx = canvasBg.getContext('2d');
            if (ctx) {
              const ratioCover = Math.max(pageWidth / img.width, pageHeight / img.height);
              const drawW = img.width * ratioCover;
              const drawH = img.height * ratioCover;
              const dx = (pageWidth - drawW) / 2;
              const dy = (pageHeight - drawH) / 2;
              ctx.drawImage(img, dx, dy, drawW, drawH);
              const bgData = canvasBg.toDataURL('image/png');
              safeAddImage(pdf, bgData, 'PNG', 0, 0, pageWidth, pageHeight);
            }
          } catch (error) {
            console.warn('Background image processing failed:', error);
          }
        }

        // 2) Temporarily remove background from element before capture
        const prevBgImage = el.style.backgroundImage;
        const prevBgColor = el.style.backgroundColor;
        el.style.backgroundImage = 'none';
        el.style.backgroundColor = 'transparent';

        // 3) Capture content and draw at original CSS size (no upscaling)
        const canvas = await createSafeCanvas(el);
        if (!canvas) {
          console.warn('Failed to create canvas for title section, skipping');
          el.style.backgroundImage = prevBgImage;
          el.style.backgroundColor = prevBgColor;
          continue;
        }

        const imgData = validateCanvasData(canvas);
        if (!imgData) {
          console.warn('Canvas validation failed for title section, using text fallback');
          const titleText = el.textContent || 'Title Section';
          const fallbackHeight = addTextFallback(pdf, titleText, margin, cursorY, pageWidth - margin * 2);
          cursorY += fallbackHeight + 20;
          el.style.backgroundImage = prevBgImage;
          el.style.backgroundColor = prevBgColor;
          continue;
        }
        const rect = el.getBoundingClientRect();
        const ptPerPx = 72 / 96; // 0.75pt per CSS px
        let widthPt = rect.width * ptPerPx;
        let heightPt = rect.height * ptPerPx;
        const scaleTitle = Math.min(1, (pageWidth - margin * 2) / widthPt, availableHeight / heightPt);
        widthPt = widthPt * scaleTitle;
        heightPt = heightPt * scaleTitle;

        // Determine the format from the image data
        const titleImageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

        if (safeAddImage(pdf, imgData, titleImageFormat, margin, cursorY, widthPt, heightPt)) {
          cursorY += heightPt + 20;
        } else {
          console.warn('Failed to add title section image to PDF, using text fallback');
          const titleText = el.textContent || 'Title Section';
          const fallbackHeight = addTextFallback(pdf, titleText, margin, cursorY, pageWidth - margin * 2);
          cursorY += fallbackHeight + 20;
        }

        // 4) Restore original styles
        el.style.backgroundImage = prevBgImage;
        el.style.backgroundColor = prevBgColor;
        continue;
      }

      // Normal blocks
      if (!block) {
        console.warn(`No block data found for element with ID ${blockId}, using text fallback`);
        const blockText = el.textContent || `Block ${blockId || 'Unknown'}`;
        const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
        cursorY += fallbackHeight + 20;
        continue;
      }

      const canvas = await createSafeCanvas(el);
      if (!canvas) {
        console.warn(`Failed to create canvas for block ${block?.id || blockId || 'Unknown'}, using text fallback`);
        const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
        const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
        cursorY += fallbackHeight + 15;
        continue;
      }

      const imgData = validateCanvasData(canvas);
      if (!imgData) {
        console.warn(`Canvas validation failed for block ${block?.id || blockId || 'Unknown'}, using text fallback`);
        const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
        const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
        cursorY += fallbackHeight + 15;
        continue;
      }

      try {
        let props;
        try {
          props = pdf.getImageProperties(imgData);
        } catch (propsError) {
          console.warn(`Failed to get image properties for block ${block?.id || blockId || 'Unknown'}:`, propsError);
          const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
          const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
          cursorY += fallbackHeight + 15;
          continue;
        }

        // Validate image properties
        if (!props || typeof props.width !== 'number' || typeof props.height !== 'number' || props.width <= 0 || props.height <= 0) {
          console.warn(`Invalid image properties for block ${block?.id || blockId || 'Unknown'}, using text fallback`);
          const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
          const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
          cursorY += fallbackHeight + 15;
          continue;
        }

        const availableWidth = pageWidth - margin * 2;
        const availableHeightForBlock = pageHeight - cursorY - margin; // Available height on current page

        let ratio = Math.min(
          1,
          availableWidth / props.width,
          Math.min(availableHeightForBlock * 0.8, availableHeight * 0.8) / props.height // Use 80% of available height to leave space
        );

        // For large content (like tables), be more conservative with sizing
        if (props.height > 600) {
          ratio = Math.min(ratio, 0.6);
        }

        // For tables specifically, ensure better width utilization
        const isTable = el.querySelector('table') || blockId?.includes('table') || blockId?.includes('yearly') || blockId?.includes('performance');
        if (isTable) {
          // Ensure tables use full width available
          ratio = Math.min(ratio, availableWidth / props.width);
          // For very tall tables, consider moving to new page
          if (props.height > 400 && availableHeightForBlock < props.height * ratio + 100) {
            // Move to new page if table is too tall for remaining space
            pdf.addPage();

            // Apply background color to new page
            if (pageBackgroundColor) {
              const [r, g, b] = (function parseColor(c: string): [number, number, number] {
                if (c.startsWith('rgb')) {
                  const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
                  if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
                }
                if (c.startsWith('#')) {
                  const hex = c.replace('#', '');
                  const bigint = parseInt(hex.length === 3 ? hex.split('').map(h => h + h).join('') : hex, 16);
                  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
                }
                return [255, 255, 255];
              })(pageBackgroundColor);
              pdf.setFillColor(r, g, b);
              pdf.rect(0, 0, pageWidth, pageHeight, 'F');
            }

            cursorY = margin;
            // Recalculate ratio for full page
            ratio = Math.min(1, availableWidth / props.width, availableHeight / props.height);
          }
        }

        const imgWidth = Math.max(props.width * ratio, 200);
        const imgHeight = Math.max(props.height * ratio, 100);

        const bufferSpace = 40;
        if (cursorY + imgHeight + bufferSpace > pageHeight - margin) {
          try {
            pdf.addPage();

            // Apply background color to new page
            if (pageBackgroundColor) {
              const [r, g, b] = (function parseColor(c: string): [number, number, number] {
                if (c.startsWith('rgb')) {
                  const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
                  if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
                }
                if (c.startsWith('#')) {
                  const hex = c.replace('#', '');
                  const bigint = parseInt(hex.length === 3 ? hex.split('').map(h => h + h).join('') : hex, 16);
                  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
                }
                return [255, 255, 255];
              })(pageBackgroundColor);
              pdf.setFillColor(r, g, b);
              pdf.rect(0, 0, pageWidth, pageHeight, 'F');
            }

            cursorY = margin;
          } catch (pageError) {
            console.warn(`Failed to add new page for block ${block?.id || blockId || 'Unknown'}:`, pageError);
            cursorY = pageHeight - margin - imgHeight;
          }
        }

        // Determine the format from the image data
        const imageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

        if (safeAddImage(pdf, imgData, imageFormat, margin, cursorY, imgWidth, imgHeight)) {
          cursorY += imgHeight + 20;
        } else {
          console.warn(`Failed to add block ${block?.id || blockId || 'Unknown'} image to PDF, using text fallback`);
          // Add text fallback for failed blocks
          const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
          const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
          cursorY += fallbackHeight + 20;
        }
      } catch (blockError) {
        console.error(`Error processing block ${block?.id || blockId || 'Unknown'}:`, blockError);
        // Add text fallback for completely failed blocks
        const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'} (Error: ${blockError instanceof Error ? blockError.message : 'Unknown error'})`;
        const fallbackHeight = addTextFallback(pdf, blockText, margin, cursorY, pageWidth - margin * 2);
        cursorY += fallbackHeight + 20;
      }
    }

    // Cleanup styles
    root.classList.remove('pdf-generation');

    // Remove injected CSS styles
    const injectedStyles = document.getElementById('pdf-capture-styles');
    if (injectedStyles) {
      injectedStyles.remove();
    }

    // Final validation - ensure we have at least some content
    if (cursorY <= margin) {
      // No content was added, add a fallback message
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text('Financial Report', margin, margin + 40);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Report content could not be generated. Please check your data and try again.', margin, margin + 80);
      pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, margin, margin + 120);
    }

    try {
      pdf.save(filename);
      console.log('PDF saved successfully');
    } catch (saveError) {
      console.error('Failed to save PDF:', saveError);
      // Try to save with a different filename
      const fallbackFilename = `report_${Date.now()}.pdf`;
      try {
        pdf.save(fallbackFilename);
        console.log(`PDF saved with fallback filename: ${fallbackFilename}`);
      } catch (fallbackSaveError) {
        console.error('Even fallback save failed:', fallbackSaveError);
        throw new Error(`PDF generation failed: Unknown error. Save also failed: ${fallbackSaveError instanceof Error ? fallbackSaveError.message : 'Unknown save error'}`);
      }
    }
  } catch (error) {
    console.error('Error during PDF generation:', error);
    // Create a minimal fallback PDF if everything else fails
    try {
      console.log('Creating fallback PDF due to error:', error);
      const fallbackPdf = new jsPDF({ unit: 'pt', format: 'a4' });
      fallbackPdf.setFontSize(16);
      fallbackPdf.setFont('helvetica', 'bold');
      fallbackPdf.setTextColor(0, 0, 0);
      fallbackPdf.text('Financial Report', 40, 40);
      fallbackPdf.setFontSize(12);
      fallbackPdf.setFont('helvetica', 'normal');
      fallbackPdf.setTextColor(100, 100, 100);
      fallbackPdf.text('PDF generation encountered an error. Please try again.', 40, 80);
      fallbackPdf.text(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`, 40, 120);
      fallbackPdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 40, 160);
      fallbackPdf.save(filename);
    } catch (fallbackError) {
      console.error('Even fallback PDF creation failed:', fallbackError);
    }

    throw error;
  }
}
