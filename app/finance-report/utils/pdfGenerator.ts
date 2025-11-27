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

// Enhanced function to detect chart elements
function isChartElement(element: HTMLElement): boolean {
  // Check for common chart library containers
  const chartSelectors = [
    '.recharts-wrapper',
    '.recharts-surface',
    '.chart-container',
    '.chart-wrapper',
    '[data-chart]',
    '[data-type="chart"]',
    '.apexcharts',
    '.chartjs',
    '.highcharts-container',
    'canvas[data-chart]'
  ];
  
  // Check if element contains chart indicators
  const hasChart = chartSelectors.some(selector => 
    element.querySelector(selector) !== null
  );
  
  // Check for SVG charts
  const hasSvgChart = element.querySelector('svg[width][height]') !== null;
  
  // Check for canvas-based charts
  const hasCanvasChart = element.querySelector('canvas[width][height]') !== null;
  
  // Check for common chart text patterns
  const textContent = element.textContent || '';
  const hasChartTerms = /chart|graph|plot|diagram|visualization/i.test(textContent);
  
  return hasChart || hasSvgChart || hasCanvasChart || hasChartTerms;
}

// Enhanced function to find good split points for charts and tables
function findVisualSplitPoint(
  canvas: HTMLCanvasElement, 
  targetHeight: number, 
  contentType: 'table' | 'chart' | 'regular'
): number {
  if (contentType === 'regular') {
    return targetHeight; // For regular content, use exact height
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return targetHeight;
  }

  try {
    const maxHeight = Math.min(targetHeight * 1.5, canvas.height);
    const searchRange = contentType === 'chart' ? 60 : 40; // More range for charts
    
    const searchStart = Math.max(0, targetHeight - searchRange);
    const searchEnd = Math.min(maxHeight, targetHeight + searchRange);

    let bestSplitPoint = targetHeight;
    let bestScore = 0;

    // For charts, look for natural visual boundaries
    if (contentType === 'chart') {
      // Look for axis lines, grid lines, or data boundaries
      for (let y = searchEnd; y >= searchStart; y -= 2) {
        let boundaryScore = 0;
        let sampleCount = 0;

        // Sample across the width to detect chart boundaries
        for (let x = 10; x < canvas.width - 10; x += 10) {
          try {
            // Check for horizontal lines (axes, grid lines)
            const lineSample = ctx.getImageData(x, y, 5, 1).data;
            const isLine = Array.from(lineSample).some(val => val < 50); // Dark line
            
            // Check for data density changes
            const aboveSample = ctx.getImageData(x, y - 10, 1, 1).data;
            const belowSample = ctx.getImageData(x, y + 10, 1, 1).data;
            
            const aboveBrightness = (aboveSample[0] + aboveSample[1] + aboveSample[2]) / 3;
            const belowBrightness = (belowSample[0] + belowSample[1] + belowSample[2]) / 3;
            const brightnessDiff = Math.abs(aboveBrightness - belowBrightness);
            
            if (isLine || brightnessDiff > 30) {
              boundaryScore++;
            }
            sampleCount++;
          } catch (e) {
            // Skip if we can't read this area
          }
        }

        if (sampleCount > 0) {
          const boundaryPercentage = boundaryScore / sampleCount;
          
          // Prefer strong visual boundaries for charts
          if (boundaryPercentage > 0.6 && boundaryPercentage > bestScore) {
            bestScore = boundaryPercentage;
            bestSplitPoint = y;
          }
        }
      }
    } 
    // For tables, use the existing logic
    else if (contentType === 'table') {
      for (let y = searchEnd; y >= searchStart; y -= 2) {
        let whitespaceScore = 0;
        let sampleCount = 0;

        for (let x = 20; x < canvas.width - 20; x += 15) {
          try {
            const imageData = ctx.getImageData(x, y, 1, 1);
            const [r, g, b, a] = imageData.data;

            if (a > 0) {
              sampleCount++;
              const brightness = (r + g + b) / 3;
              if (brightness > 200) {
                whitespaceScore++;
              }
            }
          } catch (e) {
            // Skip if we can't read this pixel
          }
        }

        if (sampleCount > 0) {
          const whitespacePercentage = whitespaceScore / sampleCount;
          if (whitespacePercentage > 0.7 && whitespacePercentage > bestScore) {
            bestScore = whitespacePercentage;
            bestSplitPoint = y;
          }
        }
      }
    }

    // If we found a good split point, use it
    if (bestScore > (contentType === 'chart' ? 0.6 : 0.7)) {
      console.log(`Found ${contentType} boundary at ${bestSplitPoint}px (score: ${Math.round(bestScore * 100)}%)`);
      return bestSplitPoint;
    }

    // Fallback: Use content-specific height adjustments
    const estimatedHeight = contentType === 'chart' ? 35 : 28;
    const roundedHeight = Math.round(targetHeight / estimatedHeight) * estimatedHeight;
    const adjustedHeight = Math.max(roundedHeight, targetHeight - (contentType === 'chart' ? 20 : 15));

    console.log(`Using estimated ${contentType} boundary at ${adjustedHeight}px`);
    return adjustedHeight;

  } catch (error) {
    console.warn(`Error finding ${contentType} split point:`, error);
    return targetHeight;
  }
}

// Helper function to safely add images to PDF with forced compression
function safeAddImage(pdf: jsPDF, imgData: string, format: string, x: number, y: number, width: number, height: number, useHeaderPage: boolean = false): boolean {
  try {
    // CRITICAL: If useHeaderPage is true, NEVER add content to page 1
    if (useHeaderPage) {
      const totalPages = pdf.getNumberOfPages();
      if (totalPages === 1) {
        console.error(`[CRITICAL ERROR] Attempted to add image to page 1 (cover page)! Blocking this operation.`);
        return false; // Block adding to page 1
      }
      // Ensure we're on page 2 or later
      pdf.setPage(2);
    }
    
    // Validate the image data
    if (!imgData || imgData === 'data:,' || imgData.length < 100) {
      console.warn('Invalid image data detected, skipping image');
      return false;
    }

    if (width <= 0 || height <= 0) {
      console.warn(`Invalid dimensions: ${width}x${height}, skipping image`);
      return false;
    }

    // Force JPEG format and lower quality for all images
    let compressedData = imgData;

    // If it's PNG, convert to JPEG for better compression
    if (imgData.startsWith('data:image/png')) {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        // Create a synchronous conversion
        const dataUrl = imgData.replace('data:image/png', 'data:image/jpeg');
        compressedData = dataUrl.replace(/data:image\/[^;]+/, 'data:image/jpeg');

        // Try to compress the data by reducing quality
        if (compressedData.includes('base64,')) {
          // This is a simplified compression - the real work is done by forcing JPEG format
          compressedData = imgData; // Keep original for now, JPEG format will compress
        }
      } catch (conversionError) {
        console.warn('PNG to JPEG conversion failed, using original');
      }
    }

    // Always use JPEG format for maximum compression
    const actualFormat = 'JPEG';

    // Try to add the image
    pdf.addImage(compressedData, actualFormat, x, y, width, height);
    return true;
  } catch (error) {
    console.error('Error adding image to PDF:', error);

    // Fallback: try with original format
    try {
      pdf.addImage(imgData, format, x, y, width, height);
      return true;
    } catch (fallbackError) {
      console.error('Fallback image add also failed:', fallbackError);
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
      scale: 7, // ULTRA EXTREME resolution (7x) for maximum clarity and size
      useCORS: true,
      allowTaint: true,
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
      backgroundColor: '#ffffff', // White background for better visibility
      logging: false,
      imageTimeout: 35000, // Extended timeout for complex components
      removeContainer: true,
      foreignObjectRendering: true, // Enable for better SVG/chart rendering
      width: minWidth,
      height: minHeight,
      windowWidth: element.scrollWidth || minWidth,
      windowHeight: element.scrollHeight || minHeight,
      onclone: (clonedDoc: Document) => {
        // Ensure all elements are visible in the cloned document
        const blockId = element.getAttribute('data-block-id');
        if (blockId) {
          const clonedElement = clonedDoc.querySelector(`[data-block-id="${blockId}"]`);
          if (clonedElement) {
            const htmlEl = clonedElement as HTMLElement;
            htmlEl.style.visibility = 'visible';
            htmlEl.style.opacity = '1';
            htmlEl.style.display = 'block';
            
            // Force visibility for all child elements (charts, tables, etc.)
            // But hide all buttons (edit buttons, header buttons, etc.)
            const allChildren = htmlEl.querySelectorAll('*');
            allChildren.forEach((child) => {
              const childEl = child as HTMLElement;
              
              // Hide all buttons - edit buttons, header buttons, delete buttons, etc.
              if (childEl.tagName === 'BUTTON' || 
                  childEl.getAttribute('role') === 'button' ||
                  childEl.classList.contains('group-hover:opacity-100') ||
                  childEl.closest('button')) {
                childEl.style.display = 'none';
                childEl.style.visibility = 'hidden';
                childEl.style.opacity = '0';
                return;
              }
              
              childEl.style.visibility = 'visible';
              childEl.style.opacity = '1';
              
              // Ensure SVG elements are visible
              if (childEl.tagName === 'svg' || childEl.closest('svg')) {
                childEl.style.display = 'block';
              }
            });
            
            // Also remove all buttons from the cloned element
            const buttons = htmlEl.querySelectorAll('button, [role="button"]');
            buttons.forEach((btn) => {
              btn.remove();
            });
          }
        }
        
        // Also ensure all charts and SVGs are visible
        const allSvgs = clonedDoc.querySelectorAll('svg, .recharts-wrapper, .recharts-surface');
        allSvgs.forEach((svg: Element) => {
          const svgEl = svg as HTMLElement;
          svgEl.style.visibility = 'visible';
          svgEl.style.opacity = '1';
          svgEl.style.display = 'block';
        });
      }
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

// Helper function to compress and resize image data for optimal PDF size
function compressImageData(canvas: HTMLCanvasElement, maxWidth: number = 2000, quality: number = 1.0): string | null {
  try {
    // Calculate optimal dimensions - high quality approach
    const aspectRatio = canvas.height / canvas.width;
    const targetWidth = Math.min(canvas.width, maxWidth);
    const targetHeight = Math.round(targetWidth * aspectRatio);

    // For maximum quality, prefer PNG for lossless compression
    if (canvas.width <= maxWidth && quality >= 0.99) {
      const pngData = canvas.toDataURL('image/png');
      if (pngData && pngData.length < 10000000) { // Allow up to 10MB PNG
        return pngData;
      }
    }

    // Create optimized canvas with better scaling
    const compressedCanvas = document.createElement('canvas');
    compressedCanvas.width = targetWidth;
    compressedCanvas.height = targetHeight;

    const ctx = compressedCanvas.getContext('2d');
    if (!ctx) return null;

    // Maximum quality image smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Draw resized image with high quality
    ctx.drawImage(canvas, 0, 0, targetWidth, targetHeight);

    // Convert to PNG for lossless compression - maximum quality
    if (quality >= 0.99) {
      const pngData = compressedCanvas.toDataURL('image/png');
      if (pngData && pngData.length < 15000000) { // Allow up to 15MB PNG
        return pngData;
      }
    }

    // Fallback to maximum quality JPEG
    return compressedCanvas.toDataURL('image/jpeg', 1.0);
  } catch (error) {
    console.error('Error compressing image:', error);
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

    // Use compression pipeline with ultra-maximum quality
    const compressedData = compressImageData(canvas, 2000, 1.0);
    if (compressedData && compressedData.length > 100) {
      return compressedData;
    }

    // Fallback to PNG for lossless compression
    try {
      const pngDataUrl = canvas.toDataURL('image/png');
      if (pngDataUrl && pngDataUrl !== 'data:,' && pngDataUrl.length > 100) {
        return pngDataUrl;
      }
    } catch (error) {
      console.error('Error converting canvas to PNG:', error);
    }

    // Last fallback to maximum quality JPEG
    try {
      const jpegDataUrl = canvas.toDataURL('image/jpeg', 1.0);
      if (jpegDataUrl && jpegDataUrl !== 'data:,' && jpegDataUrl.length > 100) {
        return jpegDataUrl;
      }
    } catch (error) {
      console.error('Error converting canvas to JPEG:', error);
    }

    // Last resort - PNG with lower quality
    try {
      const pngDataUrl = canvas.toDataURL('image/png');
      if (pngDataUrl && pngDataUrl !== 'data:,' && pngDataUrl.length > 100) {
        return pngDataUrl;
      }
    } catch (error) {
      console.error('Error converting canvas to PNG:', error);
    }

    return null;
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

// Helper function to ensure we're on the correct page (never page 1 if useHeaderPage is true)
function ensureCorrectPage(pdf: jsPDF, useHeaderPage: boolean): void {
  if (useHeaderPage) {
    const currentPage = pdf.internal.pages.length;
    if (currentPage < 2) {
      console.warn(`[PAGE FIX] Only ${currentPage} page(s) exist, adding page 2...`);
      pdf.addPage();
    }
    // Always ensure we're on page 2 or later, never page 1
    const pageNumber = pdf.internal.pages.length;
    if (pageNumber >= 2) {
      pdf.setPage(2); // Set to page 2 (first content page)
    }
  }
}

// ========== UPDATED VERSION v2.0 - Logo centered, title, period box, vertically centered ==========
function createHeaderPage(
  pdf: jsPDF,
  companyName: string,
  reportTitle: string,
  reportSubtitle?: string,
  reportDate?: string
) {
  console.log('[NEW HEADER PAGE v2.0] Starting - This is the NEW version!');
  
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Clear page to white background
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, pageWidth, pageHeight, 'F');

  // Logo dimensions - dark blue rectangular logo with light blue 'S' shape
  const logoWidth = 100;
  const logoHeight = 50;
  
  // Calculate total content height for vertical centering
  const titleFontSize = 24;
  const titleLineHeight = titleFontSize * 1.2;
  const periodBoxHeight = 38; // INCREASED from 30 to 38 to accommodate larger text
  const spacingAfterLogo = 40;
  const spacingAfterTitle = 35;
  const totalContentHeight = logoHeight + spacingAfterLogo + titleLineHeight + spacingAfterTitle + periodBoxHeight;
  
  // Vertically center the entire content block on the page
  const startY = (pageHeight - totalContentHeight) / 2;
  
  // Position logo at center-top of content block (horizontally centered)
  // FIXED: Ensure logo is perfectly centered
  const logoX = (pageWidth - logoWidth) / 2;
  const logoY = startY;
  
  console.log(`[HEADER PAGE] Logo centered - PageWidth: ${pageWidth}, LogoWidth: ${logoWidth}, LogoX: ${logoX}`);

  // Draw dark blue rectangular logo background
  pdf.setFillColor(30, 64, 175); // Dark blue #1E40AF
  pdf.roundedRect(logoX, logoY, logoWidth, logoHeight, 3, 3, 'F');

  // Draw abstract light blue/teal 'S' symbol inside - stylized 'S' shape
  pdf.setFillColor(20, 184, 166); // Light blue/teal #14B8A6
  
  // Top horizontal block (part of 'S' shape)
  pdf.roundedRect(logoX + 15, logoY + 8, logoWidth - 30, 10, 2, 2, 'F');
  // Left vertical connector (upper part of 'S')
  pdf.roundedRect(logoX + 15, logoY + 8, 8, 22, 2, 2, 'F');
  // Middle horizontal block (center of 'S')
  pdf.roundedRect(logoX + 25, logoY + 20, logoWidth - 50, 10, 2, 2, 'F');
  // Right vertical connector (lower part of 'S')
  pdf.roundedRect(logoX + logoWidth - 23, logoY + 20, 8, 22, 2, 2, 'F');
  // Bottom horizontal block (completing 'S')
  pdf.roundedRect(logoX + 15, logoY + 32, logoWidth - 30, 10, 2, 2, 'F');

  // Title - centered below logo - FIXED: Explicit center calculation with verification
  let currentY = logoY + logoHeight + spacingAfterLogo;
  pdf.setFontSize(titleFontSize);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  // Calculate exact center position for title
  const titleWidth = pdf.getTextWidth(reportTitle);
  const titleX = (pageWidth - titleWidth) / 2; // Exact center calculation
  console.log(`[HEADER PAGE] Title centered - PageWidth: ${pageWidth}, TitleWidth: ${titleWidth.toFixed(2)}, TitleX: ${titleX.toFixed(2)}, Title: "${reportTitle}"`);
  pdf.text(reportTitle, titleX, currentY);

  // Period box below title - light grey rounded rectangle - FIXED: Explicit center calculation with verification
  currentY += spacingAfterTitle;
  const periodBoxPadding = 12;
  
  // Format period text
  const periodText = reportDate || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long'
  });
  const periodLabel = `Period: ${periodText}`;
  
  pdf.setFontSize(20); // INCREASED from 14 to 20 for larger period/date text
  pdf.setFont('helvetica', 'normal');
  const periodTextWidth = pdf.getTextWidth(periodLabel);
  const periodBoxWidth = periodTextWidth + (periodBoxPadding * 2);
  // Calculate exact center position for period box - ensure it's perfectly centered
  const periodBoxX = (pageWidth - periodBoxWidth) / 2;
  console.log(`[HEADER PAGE] Period box centered - PageWidth: ${pageWidth}, BoxWidth: ${periodBoxWidth.toFixed(2)}, BoxX: ${periodBoxX.toFixed(2)}, TextWidth: ${periodTextWidth.toFixed(2)}`);
  
  // Draw light grey rounded box - centered
  pdf.setFillColor(240, 240, 240); // Light grey background
  pdf.setDrawColor(220, 220, 220); // Light grey border
  pdf.setLineWidth(0.5);
  pdf.roundedRect(periodBoxX, currentY - periodBoxHeight + periodBoxPadding, periodBoxWidth, periodBoxHeight, 4, 4, 'FD');
  
  // Draw period text inside box - centered within the box
  pdf.setTextColor(60, 60, 60); // Dark text
  // Calculate exact center of text within the box - ensure text is centered in box
  const periodTextX = periodBoxX + (periodBoxWidth / 2) - (periodTextWidth / 2);
  console.log(`[HEADER PAGE] Period text centered in box - BoxX: ${periodBoxX.toFixed(2)}, BoxCenter: ${(periodBoxX + periodBoxWidth / 2).toFixed(2)}, TextX: ${periodTextX.toFixed(2)}`);
  pdf.text(periodLabel, periodTextX, currentY - periodBoxPadding);
  
  console.log('[HEADER PAGE v2.0] Complete! Logo, title, and period box created and vertically/horizontally centered.');
  
  // ADD VISIBLE MARKER TO CONFIRM THIS CODE IS RUNNING
  // This will show as text in the PDF - if you see this, the new code is running
  pdf.setFontSize(8);
  pdf.setTextColor(200, 200, 200);
  pdf.text('v2.0-2025', pageWidth - 40, pageHeight - 10);
}

// Function to create content page header (for page 2+) - logo centered, title, period box
function createContentPageHeader(
  pdf: jsPDF,
  reportTitle: string,
  reportDate?: string
): number {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Top margin for header
  const headerTopMargin = 30;
  let currentY = headerTopMargin;

  // Logo dimensions - dark blue rectangular logo with abstract symbol
  const logoWidth = 100;
  const logoHeight = 50;
  const logoX = (pageWidth - logoWidth) / 2; // Centered
  const logoY = currentY;

  // Draw dark blue rectangular logo background
  pdf.setFillColor(30, 64, 175); // Dark blue #1E40AF
  pdf.roundedRect(logoX, logoY, logoWidth, logoHeight, 3, 3, 'F');

  // Draw abstract teal green symbol inside - three interconnected block-like shapes (forming abstract 'S' or 'E')
  pdf.setFillColor(20, 184, 166); // Teal green #14B8A6
  
  // Top horizontal block (part of 'S' shape)
  pdf.roundedRect(logoX + 15, logoY + 8, logoWidth - 30, 10, 2, 2, 'F');
  // Left vertical connector
  pdf.roundedRect(logoX + 15, logoY + 8, 8, 22, 2, 2, 'F');
  // Middle horizontal block (center of 'S')
  pdf.roundedRect(logoX + 25, logoY + 20, logoWidth - 50, 10, 2, 2, 'F');
  // Right vertical connector (lower part)
  pdf.roundedRect(logoX + logoWidth - 23, logoY + 20, 8, 22, 2, 2, 'F');
  // Bottom horizontal block (completing 'S')
  pdf.roundedRect(logoX + 15, logoY + 32, logoWidth - 30, 10, 2, 2, 'F');

  // Title below logo
  currentY += logoHeight + 25;
  pdf.setFontSize(24);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  const titleWidth = pdf.getTextWidth(reportTitle);
  pdf.text(reportTitle, (pageWidth - titleWidth) / 2, currentY);

  // Period box below title - light gray with rounded corners
  currentY += 25;
  const periodBoxPadding = 12;
  const periodBoxHeight = 38; // INCREASED from 30 to 38 to accommodate larger text
  
  // Format period text
  const periodText = reportDate || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long'
  });
  const periodLabel = `Period: ${periodText}`;
  
  pdf.setFontSize(20); // INCREASED from 14 to 20 for larger period/date text
  pdf.setFont('helvetica', 'normal');
  const periodTextWidth = pdf.getTextWidth(periodLabel);
  const periodBoxWidth = periodTextWidth + (periodBoxPadding * 2);
  const periodBoxX = (pageWidth - periodBoxWidth) / 2; // Centered
  
  // Draw light gray rounded box
  pdf.setFillColor(240, 240, 240); // Light gray
  pdf.setDrawColor(220, 220, 220); // Light gray border
  pdf.setLineWidth(0.5);
  pdf.roundedRect(periodBoxX, currentY - periodBoxHeight + periodBoxPadding, periodBoxWidth, periodBoxHeight, 4, 4, 'FD');
  
  // Draw period text inside box
  pdf.setTextColor(60, 60, 60); // Dark text
  pdf.text(periodLabel, periodBoxX + periodBoxPadding, currentY - periodBoxPadding);
  
  // Draw dashed underline for the date part
  pdf.setFontSize(20); // INCREASED from 14 to 20 for larger date underline
  const datePartStart = periodBoxX + periodBoxPadding + pdf.getTextWidth('Period: ');
  const datePartWidth = pdf.getTextWidth(periodText);
  pdf.setLineWidth(0.5);
  pdf.setDrawColor(150, 150, 150);
  // Draw dashed line
  const dashLength = 3;
  const dashGap = 2;
  let dashX = datePartStart;
  while (dashX < datePartStart + datePartWidth) {
    pdf.line(dashX, currentY + 2, Math.min(dashX + dashLength, datePartStart + datePartWidth), currentY + 2);
    dashX += dashLength + dashGap;
  }

  // Return the Y position where content should start (below period box)
  return currentY + 25; // Add spacing below period box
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

// Function to handle splitting large content across multiple pages with progressive rendering
async function handleContentSplitting(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  imgData: string,
  imgWidth: number,
  imgHeight: number,
  currentY: number,
  pageWidth: number,
  pageHeight: number,
  applyPageBackground: () => void,
  blockId: string,
  isTable: boolean = false,
  isChart: boolean = false,
  leftMargin: number = 20,
  topMargin: number = 25,
  bottomMargin: number = 20,
  rightMargin: number = 30,
  useHeaderPage: boolean = false,
  reportTitle: string = 'Financial Report',
  reportDate?: string
): Promise<number> {
  try {
    console.log(`Starting content splitting for block: ${blockId} (Table: ${isTable}, Chart: ${isChart})`);

    // Prevent splitting small charts - keep them on one page
    const minChartHeightForSplit = 300; // Don't split charts smaller than this
    if (isChart && imgHeight < minChartHeightForSplit) {
      // For small charts, try to keep them on one page
      const spaceNeeded = imgHeight + 20; // Content + buffer
      const spaceAvailable = pageHeight - currentY - bottomMargin;
      
      if (spaceNeeded > spaceAvailable && currentY > topMargin + 100) {
        // Add new page for small chart that doesn't fit
        pdf.addPage();
        applyPageBackground();
        
        // CRITICAL: Ensure we're not on page 1 (cover page) if useHeaderPage was true
        if (useHeaderPage) {
          const currentPageNum = pdf.internal.pages.length;
          if (currentPageNum === 1) {
            console.error(`[CRITICAL] Attempted to add content to page 1! Adding page 2...`);
            pdf.addPage();
            pdf.setPage(2);
          } else {
            pdf.setPage(currentPageNum);
          }
        }
        
        // Add content page header (logo, title, period box) to new page
        currentY = createContentPageHeader(pdf, reportTitle, reportDate);
      }
      
      // Add the entire chart without splitting
      const imageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const availableWidth = pageWidth - leftMargin - rightMargin;
      const imageX = leftMargin + (availableWidth - imgWidth) / 2;
      if (safeAddImage(pdf, imgData, imageFormat, imageX, currentY, imgWidth, imgHeight, useHeaderPage)) {
        currentY += imgHeight + 20;
      }
      return currentY;
    }

    // Calculate how much space we have on current page
    const remainingHeight = pageHeight - currentY - bottomMargin; // Use bottom margin for calculations

    // For the first chunk, use available space on current page
    // For subsequent chunks, use optimal page height
    let firstChunkHeight: number;
    let subsequentChunkHeight: number;

    if (isTable) {
      // For tables, use more space but leave proper bottom margin
      firstChunkHeight = Math.max(remainingHeight - 30, 200); // Leave 30pt bottom margin for proper spacing
      subsequentChunkHeight = pageHeight - topMargin - bottomMargin - 30; // Use available space minus extra bottom buffer
    } else if (isChart) {
      // For charts, be more generous to avoid awkward splits
      firstChunkHeight = Math.max(remainingHeight - 25, 250); // Leave 25pt bottom margin
      subsequentChunkHeight = pageHeight - topMargin - bottomMargin - 25; // Use available space minus extra bottom buffer
    } else {
      // Default for other content
      firstChunkHeight = Math.max(remainingHeight - 30, 200); // Leave 30pt bottom margin
      subsequentChunkHeight = pageHeight - topMargin - bottomMargin - 30; // Use available space minus extra bottom buffer
    }

    // Calculate total chunks needed and their heights
    let remainingContentHeight = imgHeight;
    let chunks: Array<{startY: number; height: number}> = [];
    let currentStartY = 0;

    // Determine content type for splitting
    const contentType = isTable ? 'table' : (isChart ? 'chart' : 'regular');

    // First chunk uses available space on current page
    if (remainingContentHeight > 0) {
      const targetFirstHeight = Math.min(firstChunkHeight, remainingContentHeight);
      // Use enhanced visual split point detection
      const actualFirstHeight = findVisualSplitPoint(canvas, targetFirstHeight, contentType);
      chunks.push({startY: currentStartY, height: actualFirstHeight});
      currentStartY += actualFirstHeight;
      remainingContentHeight -= actualFirstHeight;
    }

    // Subsequent chunks use optimal page height
    while (remainingContentHeight > 0) {
      const targetChunkHeight = Math.min(subsequentChunkHeight, remainingContentHeight);
      // Use enhanced visual split point detection
      const actualChunkHeight = findVisualSplitPoint(canvas, currentStartY + targetChunkHeight, contentType) - currentStartY;

      // Ensure we don't create negative or zero height chunks
      const finalChunkHeight = Math.max(Math.min(actualChunkHeight, remainingContentHeight), 50);

      chunks.push({startY: currentStartY, height: finalChunkHeight});
      currentStartY += finalChunkHeight;
      remainingContentHeight -= finalChunkHeight;
    }

    console.log(`Splitting ${contentType} into ${chunks.length} chunks:`,
                chunks.map((c, i) => `Chunk ${i+1}: ${c.height}pt`).join(', '));

    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
      const chunk = chunks[chunkIndex];
      const startY = chunk.startY;
      const actualChunkHeight = chunk.height;

      // Create optimized temporary canvas for this chunk
      const chunkCanvas = document.createElement('canvas');
      const scale = canvas.width / imgWidth;

      // Use progressive rendering - smaller chunks for better memory usage
      const maxChunkWidth = Math.min(canvas.width, 1200);
      const chunkScale = maxChunkWidth / canvas.width;

      chunkCanvas.width = maxChunkWidth;
      chunkCanvas.height = actualChunkHeight * scale * chunkScale;

      const chunkCtx = chunkCanvas.getContext('2d');
      if (!chunkCtx) {
        console.warn(`Failed to get context for chunk ${chunkIndex}, skipping`);
        continue;
      }

      // Enable high-quality image smoothing
      chunkCtx.imageSmoothingEnabled = true;
      chunkCtx.imageSmoothingQuality = 'high';

      // Copy and compress the relevant portion
      chunkCtx.drawImage(
        canvas,
        0, startY * scale,
        canvas.width, actualChunkHeight * scale,
        0, 0,
        chunkCanvas.width, chunkCanvas.height
      );

      // Use maximum quality compression for chunk data
      const chunkDataUrl = compressImageData(chunkCanvas, 2000, 1.0) ||
                          chunkCanvas.toDataURL('image/png') ||
                          chunkCanvas.toDataURL('image/jpeg', 1.0);

      // If this is not the first chunk, add a new page with proper top padding and margins
      if (chunkIndex > 0) {
        // Add highly visible separator before new page - double line for emphasis
        pdf.setLineWidth(4);
        pdf.setDrawColor(100, 100, 100);
        const separatorY = pageHeight - bottomMargin - 20;
        // Draw double line separator for better visibility
        pdf.line(leftMargin, separatorY, pageWidth - rightMargin, separatorY);
        pdf.setLineWidth(2);
        pdf.setDrawColor(200, 200, 200);
        pdf.line(leftMargin, separatorY + 3, pageWidth - rightMargin, separatorY + 3);
        
        pdf.addPage();
        applyPageBackground();
        
        // CRITICAL: Ensure we're not on page 1 (cover page) if useHeaderPage was true
        if (useHeaderPage) {
          const currentPageNum = pdf.internal.pages.length;
          if (currentPageNum === 1) {
            console.error(`[CRITICAL] Attempted to add content to page 1! Adding page 2...`);
            pdf.addPage();
            pdf.setPage(2);
          } else {
            pdf.setPage(currentPageNum);
          }
        }
        
        // Add content page header (logo, title, period box) to new page
        currentY = createContentPageHeader(pdf, reportTitle, reportDate);
      }

      // Add the chunk to the PDF with safe positioning to prevent cropping
      const imageFormat = chunkDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const chunkPadding = 0; // No padding
      // Calculate available width from page dimensions
      const availableWidthForChunk = pageWidth - leftMargin - rightMargin;
      // Center chunk horizontally within safe margins to prevent side cropping
      const chunkX = leftMargin + (availableWidthForChunk - imgWidth) / 2; // Center within safe area
      const chunkY = currentY; // Start from top
      if (safeAddImage(pdf, chunkDataUrl, imageFormat, chunkX, chunkY, imgWidth, actualChunkHeight, useHeaderPage)) {
        console.log(`Added chunk ${chunkIndex + 1}/${chunks.length} for block ${blockId}`);
        currentY += actualChunkHeight; // No extra spacing

        // No continuation text - make it natural like Word document
        // Just add a small buffer space for the last chunk
        if (chunkIndex === chunks.length - 1) {
          currentY += 10; // Small buffer after the complete content
        }
      } else {
        console.warn(`Failed to add chunk ${chunkIndex} for block ${blockId}`);
      }
    }

    console.log(`Completed content splitting for block: ${blockId}. Final cursor position: ${currentY}`);
    return currentY;
  } catch (error) {
    console.error(`Error in content splitting for block ${blockId}:`, error);
    // Fallback: try to add the content normally (it will be cut off but better than nothing)
    const imageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
    const availableWidth = pageWidth - leftMargin - rightMargin;
    const imageX = leftMargin + (availableWidth - imgWidth) / 2;
    safeAddImage(pdf, imgData, imageFormat, imageX, currentY, imgWidth, imgHeight, useHeaderPage);
    return currentY + imgHeight;
  }
}

// NEW FUNCTION: Check if content will fit on current page and handle page breaks properly
function checkPageBreakAndAddSeparator(
  pdf: jsPDF,
  currentY: number,
  contentHeight: number,
  pageHeight: number,
  bottomMargin: number,
  leftMargin: number,
  rightMargin: number,
  pageWidth: number
): { needsNewPage: boolean; separatorAdded: boolean } {
  const remainingSpace = pageHeight - currentY - bottomMargin;
  const needsNewPage = contentHeight > remainingSpace && currentY > 100; // Only break if we're not at the very top
  
  let separatorAdded = false;
  
  // If we need a new page and there's already content on the current page, add a separator
  if (needsNewPage && currentY > 150) { // Only add separator if we have substantial content
    try {
      // Add highly visible separator before page break - double line for emphasis
      pdf.setLineWidth(4);
      pdf.setDrawColor(100, 100, 100);
      const separatorY = pageHeight - bottomMargin - 20;
      // Draw double line separator for better visibility
      pdf.line(leftMargin, separatorY, pageWidth - rightMargin, separatorY);
      pdf.setLineWidth(2);
      pdf.setDrawColor(200, 200, 200);
      pdf.line(leftMargin, separatorY + 3, pageWidth - rightMargin, separatorY + 3);
      separatorAdded = true;
    } catch (separatorError) {
      console.warn('Failed to add page separator:', separatorError);
    }
  }
  
  return { needsNewPage, separatorAdded };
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
    root.style.fontSize = '15px'; // Smaller base font for more compact content
    root.style.width = '1100px'; // Set fixed width to ensure proper card wrapping
    root.style.maxWidth = '1100px';

    pdfCaptureStyles.textContent = `
      .pdf-generation * {
        border-radius: 0 !important;
      }
      .pdf-generation .react-grid-layout {
        position: static !important;
        width: 100% !important;
        min-width: 100% !important;
      }
      .pdf-generation .react-grid-item {
        position: static !important;
        transform: none !important;
        transition: none !important;
        margin: 0 !important;
        margin-bottom: 0 !important;
        padding: 0 !important;
        display: block !important;
        width: 100% !important;
        height: auto !important;
        min-height: auto !important;
        max-height: none !important;
      }
      /* Remove all padding/margin from title section during PDF generation */
      .pdf-generation [data-block-id="title-section"],
      .pdf-generation [data-block-id="title-section"] *,
      .pdf-generation .report-section[data-block-id="title-section"] {
        margin: 0 !important;
        margin-top: 0 !important;
        margin-bottom: 0 !important;
        padding: 0 !important;
        padding-top: 0 !important;
        padding-bottom: 0 !important;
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
          height: auto !important;
          min-height: auto !important;
          max-height: none !important;
          overflow: visible !important;
          word-wrap: break-word !important;
          margin: 0 !important;
          padding: 0 !important;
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
            font-size: 40px !important;
          }
          .pdf-generation h2 {
            font-size: 34px !important;
          }
          .pdf-generation h3 {
            font-size: 28px !important;
          }
          .pdf-generation h4 {
            font-size: 24px !important;
          }
          .pdf-generation p, .pdf-generation div, .pdf-generation span {
            font-size: 16px !important;
            line-height: 1 !important;
            word-wrap: normal !important;
            word-break: normal !important;
            white-space: normal !important;
            overflow-wrap: normal !important;
            hyphens: none !important;
            max-width: 100% !important;
          }
          .pdf-generation .text-xs {
            font-size: 15px !important;
          }
          .pdf-generation .text-sm {
            font-size: 18px !important;
          }
          .pdf-generation .text-base {
            font-size: 20px !important;
          }
          .pdf-generation .text-lg {
            font-size: 22px !important;
          }
          .pdf-generation .text-xl {
            font-size: 26px !important;
          }
          .pdf-generation .text-2xl {
            font-size: 30px !important;
          }
          .pdf-generation .text-3xl {
            font-size: 36px !important;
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

          /* Force simple flex layout ONLY for MetricsBlock containers - bypass @container issues */
          .pdf-generation .\\@container {
            width: 100% !important;
            max-width: 100% !important;
          }
          .pdf-generation .\\@container .grid {
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 16px !important;
            width: 100% !important;
            justify-content: flex-start !important;
          }
          .pdf-generation .\\@container .grid > * {
            flex: 1 1 200px !important;
            min-width: 200px !important;
            max-width: none !important;
          }
          /* Responsive card wrapping based on container width */
          .pdf-generation .\\@container[style*="width: 800px"] .grid > * {
            width: calc(50% - 8px) !important;
            max-width: calc(50% - 8px) !important;
            min-width: 150px !important;
          }
          /* If container is very narrow, force single column */
          .pdf-generation .\\@container[style*="width: 600px"] .grid > * {
            width: calc(100% - 16px) !important;
            max-width: calc(100% - 16px) !important;
          }
          /* Force metric cards to be visible - ONLY in @container elements */
          .pdf-generation .\\@container .bg-card {
            display: block !important;
            opacity: 1 !important;
            visibility: visible !important;
            min-height: 120px !important;
            background: white !important;
            border: 1px solid #e5e7eb !important;
          }


          /* Specific targeting for shadcn Card components */
          .pdf-generation .card,
          .pdf-generation [data-card],
          .pdf-generation [class*="border"],
          .pdf-generation [class*="shadow"],
          .pdf-generation [class*="bg-card"],
          .pdf-generation [class*="rounded"] {
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            border-radius: 0 !important;
          }

          /* Target Revenue Chart specific structure */
          .pdf-generation .report-section .card,
          .pdf-generation .report-section [class*="card"],
          .pdf-generation [class*="border-none"] {
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            border-radius: 0 !important;
          }

          /* Ultra aggressive - remove ALL borders and shadows */
          .pdf-generation *,
          .pdf-generation *::before,
          .pdf-generation *::after {
            border: none !important;
            box-shadow: none !important;
            outline: none !important;
          }

          /* Increase font size of period and date text in PDF */
          .pdf-generation [data-block-id="title-section"] .inline-flex.items-center,
          .pdf-generation [data-block-id="title-section"] .inline-flex.items-center *,
          .pdf-generation [data-block-id="title-section"] .inline-flex.items-center span,
          .pdf-generation [data-block-id="title-section"] .inline-flex.items-center div,
          .pdf-generation .relative.flex.justify-center.items-center,
          .pdf-generation .relative.flex.justify-center.items-center *,
          .pdf-generation .relative.flex.justify-center.items-center span,
          .pdf-generation .relative.flex.justify-center.items-center div,
          .pdf-generation .date-picker-container,
          .pdf-generation .date-picker-container *,
          .pdf-generation .date-picker-container span {
            font-size: 20pt !important;
          }

          /* Hide all edit buttons and header edit buttons during PDF generation */
          .pdf-generation button,
          .pdf-generation button[title*="Edit"],
          .pdf-generation button[title*="edit"],
          .pdf-generation button[aria-label*="Edit"],
          .pdf-generation button[aria-label*="edit"],
          .pdf-generation [class*="edit-button"],
          .pdf-generation [class*="EditButton"],
          .pdf-generation .group button,
          .pdf-generation button.group-hover\\:opacity-100,
          .pdf-generation [data-edit],
          .pdf-generation [data-edit-button],
          .pdf-generation [data-block-id] button,
          .pdf-generation .report-section button,
          .pdf-generation .card-header button,
          .pdf-generation header button,
          .pdf-generation .group button[class*="absolute"],
          .pdf-generation button[class*="absolute top-1 right-1"],
          .pdf-generation .group button[class*="text-red-500"],
          .pdf-generation button[title="Delete"],
          .pdf-generation .opacity-0.group-hover\\:opacity-100 {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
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

    // FORCE AUTO-HEIGHT: Reset all height constraints to let content flow naturally
    root.style.height = 'auto';
    root.style.minHeight = 'auto';
    root.style.maxHeight = 'none';

    // Reset height for all block containers to allow auto-sizing
    const allBlocks = root.querySelectorAll('[data-block-id]');
    allBlocks.forEach(block => {
      const el = block as HTMLElement;
      el.style.height = 'auto';
      el.style.minHeight = 'auto';
      el.style.maxHeight = 'none';
      // Also reset any grid containers inside blocks
      const gridContainers = el.querySelectorAll('.grid, .react-grid-layout, [style*="gridTemplateColumns"]');
      gridContainers.forEach(grid => {
        const gridEl = grid as HTMLElement;
        gridEl.style.height = 'auto';
        gridEl.style.minHeight = 'auto';
        gridEl.style.maxHeight = 'none';
      });
    });

    // Force multiple layout recalculations to let auto-height stabilize
    for (let i = 0; i < 3; i++) {
      root.offsetHeight; // Trigger reflow
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    const gridLayout = root.querySelector('.react-grid-layout');
    let elements: HTMLElement[] = []; // Changed to 'let' to allow filtering
    const foundElementsDebug: { blockId: string; found: boolean; rect?: DOMRect; visible?: boolean }[] = [];
    const processedBlockIds = new Set<string>();

    // Find ALL elements with data-block-id in DOM order (this preserves layout order)
    const allBlockElements = root.querySelectorAll<HTMLElement>('[data-block-id]');

    // Create a map of block IDs to blocks for quick lookup
    const blockMap = new Map(blocks.map(block => [block.id, block]));

    // Process elements in DOM order to maintain frontend layout sequence
    allBlockElements.forEach(el => {
      const blockId = el.getAttribute('data-block-id');
      if (blockId && !processedBlockIds.has(blockId)) {
        const rect = el.getBoundingClientRect();
        const visible = rect.width > 0 && rect.height > 0;

        // Only include elements that are either in the blocks array or have meaningful content
        const hasBlock = blockMap.has(blockId);
        const hasContent = visible || el.textContent?.trim();

        if (hasBlock || hasContent) {
          elements.push(el);
          foundElementsDebug.push({ blockId, found: true, rect, visible });
          processedBlockIds.add(blockId);

          if (!hasBlock) {
            console.log(`Found element in DOM but not in blocks array: ${blockId} - including in PDF`);
          }
        }
      }
    });

    // Log any blocks from the blocks array that weren't found in DOM
    for (const block of blocks) {
      if (!processedBlockIds.has(block.id)) {
        foundElementsDebug.push({ blockId: block.id, found: false });
        console.warn(`Block ${block.id} exists in blocks array but not found in DOM`);
      }
    }

    // FILTER OUT title-section if useHeaderPage is true - it should NOT appear in content
    // The cover page already has the header, so skip title-section element completely
    if (useHeaderPage) {
      const initialElementCount = elements.length;
      const initialElementIds = elements.map(el => el.getAttribute('data-block-id')).join(', ');
      console.log(`[FILTER] Before filtering: ${initialElementCount} elements - [${initialElementIds}]`);
      
      elements = elements.filter(el => {
        const blockId = el.getAttribute('data-block-id');
        if (blockId === 'title-section') {
          console.log(`[FILTER] Removing title-section element - cover page already created`);
          return false; // Remove title-section from elements array
        }
        return true; // Keep all other elements
      });
      
      const filteredElementCount = elements.length;
      const filteredElementIds = elements.map(el => el.getAttribute('data-block-id')).join(', ');
      console.log(`[FILTER] After filtering: ${filteredElementCount} elements - [${filteredElementIds}]`);
      console.log(`[FILTER] Removed ${initialElementCount - filteredElementCount} title-section element(s)`);
    }

    // Sort elements by their visual position to handle side-by-side layouts correctly
    // This ensures side-by-side items appear in the correct order in PDF
    elements.sort((a, b) => {
      const aRect = a.getBoundingClientRect();
      const bRect = b.getBoundingClientRect();

      // First sort by Y position (row order)
      const yDiff = aRect.top - bRect.top;
      if (Math.abs(yDiff) > 20) { // 20px threshold for being on same "row"
        return yDiff;
      }

      // If elements are on the same row (within 20px), sort by X position (left to right)
      return aRect.left - bRect.left;
    });

    console.log('PDF element processing order:', elements.map(el => {
      const rect = el.getBoundingClientRect();
      return `${el.getAttribute('data-block-id')} (${Math.round(rect.left)}, ${Math.round(rect.top)})`;
    }).join(' -> '));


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

    const pdf = new jsPDF({
      unit: 'pt',
      format: 'a4',
      compress: true, // Enable PDF compression
      // Make PDF interactive - preserve links and forms
      putOnlyUsedFonts: true,
      floatPrecision: 16,
      // Enable interactive features
      precision: 16
    });
    
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    // ULTRA-COMPREHENSIVE PDF viewer features for MAXIMUM interactivity
    (pdf as any).setViewerPreferences({
      HideToolbar: false,
      HideMenubar: false,
      HideWindowUI: false,
      FitWindow: true, // Fit window for better viewing
      CenterWindow: true, // Center window for better presentation
      DisplayDocTitle: true,
      NonFullScreenPageMode: 'UseOutlines', // Show outlines/bookmarks
      Direction: 'L2R',
      PrintScaling: 'AppDefault',
      Duplex: 'Simplex', // Single-sided printing
      PickTrayByPDFSize: false,
      PrintPageRange: [],
      NumCopies: 1,
      // Additional interactive features
      ViewArea: 'MediaBox',
      ViewClip: 'MediaBox',
      PrintArea: 'MediaBox',
      PrintClip: 'MediaBox',
      BaseURI: window.location.origin,
      Language: 'en-US',
      // Enhanced interactivity - MAXIMUM features
      PageMode: 'UseOutlines', // Show bookmarks panel automatically
      PageLayout: 'SinglePage', // Single page view
      OpenAction: {
        Type: 'GoTo',
        S: 'XYZ',
        D: [0, pageHeight, null], // Open at top of cover page
        NewWindow: false
      },
      // Additional interactive features
      EnableForms: true, // Enable form fields if any
      EnableJavaScript: false, // Disable JS for security but keep other features
      EnableFileAttachments: false,
      // Navigation enhancements
      View: 'FitH', // Fit to height
      Page: 'Fit' // Fit page to window
    });
    
    // Enable additional PDF features for interactivity
    try {
      // Add document information for better searchability
      (pdf as any).setProperties({
        title: reportTitle || 'Financial Report',
        subject: reportSubtitle || 'Financial Report',
        author: companyName || 'FinanceIQ',
        keywords: 'financial, report, interactive, analytics, dashboard, ' + (reportTitle || ''),
        creator: 'FinanceIQ',
        producer: 'FinanceIQ PDF Generator v2.0',
        modDate: new Date(),
        creationDate: new Date(),
        trapped: 'False'
      });
    } catch (e) {
      console.log('Could not set additional properties:', e);
    }
    // OPTIMIZED margins - prevent content cropping on sides with proper padding
    const leftMargin = 40;   // Left padding to prevent content going to edge
    const rightMargin = 40;  // Right padding to prevent content going to edge
    const topMargin = 40;    // Top padding - content should NOT start at 0
    const bottomMargin = 40; // Bottom padding for footer and spacing
    // Calculate content width with safe margins to prevent cropping
    const contentWidth = pageWidth - leftMargin - rightMargin;
    const availableHeight = pageHeight - topMargin - bottomMargin;

    // Get background color from the first element to apply consistently across all pages
    let pageBackgroundColor: string | undefined;
    if (elements.length > 0) {
      const firstElement = elements[0];
      const { color } = getComputedBackground(firstElement);
      pageBackgroundColor = color;
    }

    // Helper function to parse color
    const parseColor = (c: string): [number, number, number] => {
      if (c.startsWith('rgb')) {
        const m = c.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
      }
      if (c.startsWith('#')) {
        const hex = c.replace('#', '');
        const bigint = parseInt(hex.length === 3 ? hex.split('').map(h => h + h).join('') : hex, 16);
        return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
      }
      return [52, 55, 65]; // Default dark background (dark gray)
    };

    // Helper function to apply background to current page
    const applyPageBackground = () => {
      if (pageBackgroundColor) {
        const [r, g, b] = parseColor(pageBackgroundColor);
        pdf.setFillColor(r, g, b);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');
      }
    };

    // Helper function to add page numbers and footer information
    const addPageFooter = (pageNum: number, totalPages: number) => {
      const footerY = pageHeight - 20;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(120, 120, 120);
      
      // Add page number (e.g., "Page 1 of 5")
      const pageText = `Page ${pageNum} of ${totalPages}`;
      const pageTextWidth = pdf.getTextWidth(pageText);
      pdf.text(pageText, (pageWidth - pageTextWidth) / 2, footerY);
      
      // Add company name on the left
      if (companyName) {
        pdf.text(companyName, leftMargin, footerY);
      }
      
      // Add generation date on the right
      const dateText = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
      const dateTextWidth = pdf.getTextWidth(dateText);
      pdf.text(dateText, pageWidth - rightMargin - dateTextWidth, footerY);
    };

    // PERFECT PDF STRUCTURE: First page is dedicated cover page, content starts on second page
    let cursorY: number;
    
    if (useHeaderPage) {
      // CRITICAL: Ensure we're on page 1 before creating cover page
      pdf.setPage(1);
      console.log(`[COVER PAGE] Starting cover page creation on page 1`);
      
      // Create dedicated cover page on first page - full page cover
      createHeaderPage(pdf, companyName, reportTitle, reportSubtitle, reportDate);
      
      // CRITICAL: Verify we're still on page 1 after cover page creation
      const pageAfterCover = pdf.internal.pages.length;
      if (pageAfterCover !== 1) {
        console.error(`[CRITICAL ERROR] Cover page creation resulted in ${pageAfterCover} pages instead of 1!`);
      }
      console.log(`[COVER PAGE] Cover page created on page 1 (total pages: ${pageAfterCover})`);
      
      // CRITICAL: Explicitly stay on page 1 to ensure cover page is complete
      pdf.setPage(1);
      
      // Add new page for content - content ALWAYS starts on second page from absolute top
      pdf.addPage();
      
      // CRITICAL: Verify we now have 2 pages
      const pagesAfterAdd = pdf.getNumberOfPages();
      if (pagesAfterAdd !== 2) {
        console.error(`[CRITICAL ERROR] After adding page 2, we have ${pagesAfterAdd} pages instead of 2!`);
        if (pagesAfterAdd < 2) {
          pdf.addPage();
        }
      }
      
      // CRITICAL: Explicitly set page 2 as current - ABSOLUTELY NO CONTENT ON PAGE 1
      pdf.setPage(2);
      const verifiedPage = pdf.internal.pages.length;
      console.log(`[COVER PAGE] Now on page 2 for content (total pages: ${verifiedPage})`);
      
      // CRITICAL: Double-check we're on page 2
      if (verifiedPage < 2) {
        console.error(`[CRITICAL ERROR] Page 2 doesn't exist! Creating it now...`);
        pdf.addPage();
        pdf.setPage(2);
      }
      
      applyPageBackground();
      // Add content page header (logo, title, period box) to page 2
      cursorY = createContentPageHeader(pdf, reportTitle, reportDate);
      
      console.log(`[COVER PAGE] Cover page complete. Ready to process ${elements.length} content elements on page 2`);
    } else {
      // No cover page - add content page header to first page
      applyPageBackground();
      cursorY = createContentPageHeader(pdf, reportTitle, reportDate);
    }
    
    // CRITICAL: Ensure we're on page 2 before processing ANY elements
    if (useHeaderPage) {
      const totalPagesBeforeProcessing = pdf.getNumberOfPages();
      console.log(`[PDF] About to process ${elements.length} elements - total pages: ${totalPagesBeforeProcessing}`);
      
      // DOUBLE-CHECK: Ensure page 2 exists and we're on it
      if (totalPagesBeforeProcessing < 2) {
        console.error(`[CRITICAL ERROR] Page 2 doesn't exist! Adding it now...`);
        pdf.addPage();
      }
      
      // Force to page 2 - ABSOLUTELY CRITICAL
      pdf.setPage(2);
      const verifiedPageCount = pdf.getNumberOfPages();
      console.log(`[PDF] VERIFIED: Now on page 2 (total pages: ${verifiedPageCount}) - ready to process ${elements.length} elements`);
      
      // Reset cursorY to topMargin to start with proper padding
      cursorY = topMargin;
      console.log(`[PDF] Reset cursorY to ${topMargin} - content will start with proper padding on page 2`);
    }
    
    for (let i = 0; i < elements.length; i++) {
      // CRITICAL: Before processing ANY element, verify we're NOT on page 1
      if (useHeaderPage) {
        const totalPages = pdf.getNumberOfPages();
        // CRITICAL: If we only have 1 page, we MUST add page 2 before processing content
        if (totalPages === 1) {
          console.error(`[CRITICAL ERROR] Only 1 page exists before processing element ${i}! Adding page 2...`);
          pdf.addPage();
          pdf.setPage(2);
          cursorY = topMargin;
        } else {
          // Ensure we're on page 2 or later (NEVER page 1)
          pdf.setPage(2);
        }
        
        // Final safety check: verify we have at least 2 pages
        const verifiedPages = pdf.getNumberOfPages();
        if (verifiedPages < 2) {
          console.error(`[CRITICAL ERROR] Still only ${verifiedPages} page(s)! This should never happen.`);
          pdf.addPage();
          pdf.setPage(2);
          cursorY = topMargin;
        }
      }
      
      const el = elements[i];
      const blockId = el.getAttribute('data-block-id');
      let block = blocks.find(b => b.id === blockId);
      const isTitle = blockId === 'title-section';

      // SKIP title-section on cover page if useHeaderPage is true
      // The cover page is already created, so skip the title-section element
      if (useHeaderPage && isTitle) {
        console.log(`[SKIP] Skipping title-section element - cover page already created`);
        continue; // Skip this element - cover page already has the header
      }

      // Enhanced content type detection
      const isTable = el.querySelector('table') !== null;
      const isChart = isChartElement(el);
      const hasLargeSvg = el.querySelector('svg[width][height]') !== null;
      const isDataVisualization = isChart || hasLargeSvg;

      console.log(`Processing ${blockId} - Table: ${isTable}, Chart: ${isChart}, Visualization: ${isDataVisualization}`);

      // Check if this is a page break element
      const isPageBreak = el.hasAttribute('data-page-break') || block?.type === 'pageBreak';

      if (isPageBreak) {
        // Force a page break by adding a new page with visible separator
        try {
          // Add highly visible separator before page break - double line
          if (cursorY > topMargin + 50) {
            // Only add separator if we're not at the start of a page
            pdf.setLineWidth(4);
            pdf.setDrawColor(100, 100, 100);
            const separatorY = pageHeight - bottomMargin - 20;
            pdf.line(leftMargin, separatorY, pageWidth - rightMargin, separatorY);
            pdf.setLineWidth(2);
            pdf.setDrawColor(200, 200, 200);
            pdf.line(leftMargin, separatorY + 3, pageWidth - rightMargin, separatorY + 3);
          }
          
          pdf.addPage();

          // Apply background color to new page
          applyPageBackground();

          // Start from top with proper padding
          cursorY = topMargin; // Start with top margin/padding
          
          // CRITICAL: Ensure we're not on page 1 (cover page) if useHeaderPage was true
          if (useHeaderPage) {
            const currentPageNum = pdf.internal.pages.length;
            if (currentPageNum === 1) {
              console.error(`[CRITICAL] Page break created page 1! Adding page 2...`);
              pdf.addPage();
              pdf.setPage(2);
              cursorY = topMargin;
            } else {
              pdf.setPage(Math.max(2, currentPageNum));
            }
          }

          // Add a visual indicator for the page break if there's a label
          if (block?.type === 'pageBreak' && (block as any).label) {
            pdf.setFontSize(12);
            pdf.setFont('helvetica', 'bold');
            pdf.setTextColor(100, 100, 100);
            const labelWidth = pdf.getTextWidth((block as any).label);
            pdf.text((block as any).label, (pageWidth - labelWidth) / 2, cursorY);
            cursorY += 25;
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
        const { imageUrl } = getComputedBackground(el);
        // Always apply the consistent background color
        applyPageBackground();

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
          const fallbackHeight = addTextFallback(pdf, titleText, 0, cursorY, pageWidth);
          cursorY += fallbackHeight;
          el.style.backgroundImage = prevBgImage;
          el.style.backgroundColor = prevBgColor;
          continue;
        }
        const rect = el.getBoundingClientRect();
        const ptPerPx = 72 / 96; // 0.75pt per CSS px
        let widthPt = rect.width * ptPerPx;
        let heightPt = rect.height * ptPerPx;

        // For title section, make it 100% size and center it
        const scaleTitle = .8; // Fixed 100% scale
        widthPt = widthPt * scaleTitle;
        heightPt = heightPt * scaleTitle;

        // Determine the format from the image data
        const titleImageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

        // Center the title both horizontally and vertically
        const titleX = (pageWidth - widthPt) / 2;
        const titleY = (pageHeight - heightPt) / 2;

        if (safeAddImage(pdf, imgData, titleImageFormat, titleX, titleY, widthPt, heightPt, false)) {
          cursorY += heightPt;
        } else {
          console.warn('Failed to add title section image to PDF, using text fallback');
          const titleText = el.textContent || 'Title Section';
          const fallbackY = pageHeight / 2;
          const fallbackHeight = addTextFallback(pdf, titleText, leftMargin, fallbackY, contentWidth);
        }

        // 4) Restore original styles
        el.style.backgroundImage = prevBgImage;
        el.style.backgroundColor = prevBgColor;

        // Don't add a new page - continue on the same page with proper spacing
        cursorY += 30; // Add spacing after title section
        continue;
      }

      // Normal blocks - handle elements that don't have corresponding block objects
      if (!block) {
        // Try to find the block using the blockMap we created earlier
        block = blockMap.get(blockId || '') || undefined;

        if (!block) {
          console.log(`Processing element without block data: ${blockId}, treating as regular content`);
          // Create a temporary block object for elements found but not in blocks array
          block = { id: blockId || 'unknown', type: 'content' };
        }
      }

      const canvas = await createSafeCanvas(el);
      if (!canvas) {
        console.warn(`Failed to create canvas for block ${block?.id || blockId || 'Unknown'}, using text fallback`);
        const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
        const fallbackHeight = addTextFallback(pdf, blockText, 0, cursorY, pageWidth);
        cursorY += fallbackHeight;
        continue;
      }

      const imgData = validateCanvasData(canvas);
      if (!imgData) {
        console.warn(`Canvas validation failed for block ${block?.id || blockId || 'Unknown'}, using text fallback`);
        const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
        const fallbackHeight = addTextFallback(pdf, blockText, 0, cursorY, pageWidth);
        cursorY += fallbackHeight;
        continue;
      }

      try {
        let props;
        try {
          props = pdf.getImageProperties(imgData);
        } catch (propsError) {
          console.warn(`Failed to get image properties for block ${block?.id || blockId || 'Unknown'}:`, propsError);
          const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
          const fallbackHeight = addTextFallback(pdf, blockText, leftMargin, cursorY, contentWidth);
          cursorY += fallbackHeight;
          continue;
        }

        // Validate image properties
        if (!props || typeof props.width !== 'number' || typeof props.height !== 'number' || props.width <= 0 || props.height <= 0) {
          console.warn(`Invalid image properties for block ${block?.id || blockId || 'Unknown'}, using text fallback`);
          const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
          const fallbackHeight = addTextFallback(pdf, blockText, leftMargin, cursorY, contentWidth);
          cursorY += fallbackHeight;
          continue;
        }

        const availableWidth = contentWidth;
        let availableHeightForBlock = pageHeight - cursorY - bottomMargin; // Available height on current page

        // Check if this content is too big for remaining space on current page
        const minHeightNeeded = (props.height / props.width) * availableWidth + 100; // Estimate height needed + buffer
        
        // NEW: Use the improved page break checker
        const { needsNewPage, separatorAdded } = checkPageBreakAndAddSeparator(
          pdf, cursorY, minHeightNeeded, pageHeight, bottomMargin, leftMargin, rightMargin, pageWidth
        );

        if (needsNewPage) {
          // Move to new page for large content - start from absolute top
          pdf.addPage();
          applyPageBackground();
          
          // CRITICAL: Ensure we're not on page 1 (cover page) if useHeaderPage was true
          if (useHeaderPage) {
            const currentPageNum = pdf.internal.pages.length;
            if (currentPageNum === 1) {
              console.error(`[CRITICAL] Attempted to add content to page 1! Adding page 2...`);
              pdf.addPage();
              pdf.setPage(2);
            } else {
              pdf.setPage(currentPageNum);
            }
          }
          
          // Add content page header (logo, title, period box) to new page
          cursorY = createContentPageHeader(pdf, reportTitle, reportDate);
          availableHeightForBlock = pageHeight - cursorY - bottomMargin; // Use available space below header
        }
        
        // CRITICAL: Before adding ANY content, verify we're NOT on page 1
        if (useHeaderPage) {
          const totalPagesBeforeAdd = pdf.getNumberOfPages();
          if (totalPagesBeforeAdd === 1) {
            console.error(`[CRITICAL ERROR] About to add content to page 1! Moving to page 2...`);
            pdf.addPage();
            pdf.setPage(2);
            cursorY = topMargin;
          } else {
            // Ensure we're on page 2 or later (NEVER page 1)
            pdf.setPage(2);
          }
        }

        // FLEXIBLE width - prevent cropping, adapt to content size intelligently
        const padding = 0; // No padding to maximize usable space
        // Calculate safe width that prevents cropping - use 92% of available width for safety
        const safeMaxWidth = availableWidth * 0.92; // 92% to prevent any cropping
        const maxAllowedWidth = safeMaxWidth; // Use safe width

        // Intelligent content sizing - flexible to accommodate any content size without cropping
        let imgWidth, imgHeight;

        if (props.width > maxAllowedWidth) {
          // Content is wider - scale down to fit safely within page boundaries
          const ratio = maxAllowedWidth / props.width;
          imgWidth = maxAllowedWidth;
          imgHeight = props.height * ratio;
        } else if (props.width < availableWidth * 0.4) {
          // Content is small - scale up for better visibility (up to 2.2x) but stay within safe bounds
          const scaleFactor = Math.min(2.2, (safeMaxWidth * 0.9) / props.width);
          imgWidth = props.width * scaleFactor;
          imgHeight = props.height * scaleFactor;
          // Ensure it doesn't exceed safe width
          if (imgWidth > safeMaxWidth) {
            const ratio = safeMaxWidth / imgWidth;
            imgWidth = safeMaxWidth;
            imgHeight = imgHeight * ratio;
          }
        } else {
          // Content is medium size - use natural size or scale up, but stay within safe bounds
          const scaleFactor = Math.min(1.6, safeMaxWidth / props.width);
          imgWidth = props.width * scaleFactor;
          imgHeight = props.height * scaleFactor;
          // Ensure it doesn't exceed safe width
          if (imgWidth > safeMaxWidth) {
            const ratio = safeMaxWidth / imgWidth;
            imgWidth = safeMaxWidth;
            imgHeight = imgHeight * ratio;
          }
        }
        
        // Final safety check - ensure width never exceeds safe boundaries
        imgWidth = Math.min(imgWidth, safeMaxWidth);

        // Check if content is too tall for remaining space and handle splitting
        const maxAllowedHeight = pageHeight - cursorY - bottomMargin - 30; // Available space minus buffer and proper bottom spacing
        const shouldSplitContent = imgHeight > maxAllowedHeight && maxAllowedHeight > 200; // Only split if we have reasonable space left

        if (shouldSplitContent) {
          console.log(`Content too tall for current page, splitting: ${block?.id || blockId || 'Unknown'}`);

          // Use enhanced content type detection for splitting
          const isTableForSplit = el.querySelector('table') !== null;
          const isChartForSplit = isChartElement(el);

          console.log(`Content type detection for splitting - Table: ${isTableForSplit}, Chart: ${isChartForSplit}`);

          // Split content across multiple pages and get the final cursor position
          cursorY = await handleContentSplitting(pdf, canvas, imgData, imgWidth, imgHeight, cursorY, pageWidth, pageHeight, applyPageBackground, block?.id || blockId || 'Unknown', isTableForSplit, isChartForSplit, leftMargin, topMargin, bottomMargin, rightMargin, useHeaderPage, reportTitle, reportDate);

          // Add natural spacing after split content (like Word document spacing between elements)
          cursorY += 30;
          continue;
        }

        const bufferSpace = 40;
        // Only add a new page if there's already content on the current page AND content won't fit
        // If the page is empty (cursorY <= topMargin + 50), allow the content to be placed even if it's large
        // Don't skip pages unnecessarily - use all available space
        if (cursorY + imgHeight + bufferSpace > pageHeight - bottomMargin && cursorY > topMargin + 50) {
        // Check if we can fit at least some content on current page before adding new page
        const spaceLeft = pageHeight - bottomMargin - cursorY;
        if (spaceLeft < 100) { // Only add new page if less than 100pt space left
          try {
            // Add highly visible separator before new page - double line for emphasis
            pdf.setLineWidth(4);
            pdf.setDrawColor(100, 100, 100);
            const separatorY = pageHeight - bottomMargin - 20;
            // Draw double line separator for better visibility
            pdf.line(leftMargin, separatorY, pageWidth - rightMargin, separatorY);
            pdf.setLineWidth(2);
            pdf.setDrawColor(200, 200, 200);
            pdf.line(leftMargin, separatorY + 3, pageWidth - rightMargin, separatorY + 3);
            
            pdf.addPage();

            // Apply background color to new page
            applyPageBackground();
            
            // CRITICAL: Ensure we're not on page 1 (cover page) if useHeaderPage was true
            if (useHeaderPage) {
              const currentPageNum = pdf.internal.pages.length;
              if (currentPageNum === 1) {
                console.error(`[CRITICAL] New page created page 1! Adding page 2...`);
                pdf.addPage();
                pdf.setPage(2);
              } else {
                pdf.setPage(currentPageNum);
              }
            }
            
            // Add content page header (logo, title, period box) to new page
            cursorY = createContentPageHeader(pdf, reportTitle, reportDate);
          } catch (pageError) {
            console.warn(`Failed to add new page for block ${block?.id || blockId || 'Unknown'}:`, pageError);
              cursorY = topMargin; // Start with padding even on error
            }
          } else {
            // Content fits on current page - keep current cursorY position (don't move to bottom)
            // cursorY stays at current position - content will be placed at currentY
          }
        }

        // CRITICAL: Before adding ANY content, verify we're NOT on page 1
        if (useHeaderPage) {
          const totalPagesBeforeAdd = pdf.getNumberOfPages();
          if (totalPagesBeforeAdd === 1) {
            console.error(`[CRITICAL ERROR] About to add content to page 1! Moving to page 2...`);
            pdf.addPage();
            pdf.setPage(2);
            cursorY = topMargin;
          } else {
            // Ensure we're on page 2 or later (NEVER page 1)
            pdf.setPage(2);
          }
        }
        
        // Determine the format from the image data
        const imageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

        // Position content with safe margins to prevent cropping
        const contentPadding = 0; // No padding
        // Center content horizontally within safe margins to prevent side cropping
        const imageX = leftMargin + (availableWidth - imgWidth) / 2; // Center within safe area
        const imageY = cursorY; // Top position - no padding
        const paddedWidth = imgWidth; // Use calculated safe width
        const paddedHeight = imgHeight; // Use calculated safe height
        
        if (safeAddImage(pdf, imgData, imageFormat, imageX, imageY, paddedWidth, paddedHeight, useHeaderPage)) {
          cursorY += paddedHeight; // No extra spacing
          
          // Add spacing after content (like Word document spacing between elements)
          cursorY += 20;
        } else {
          console.warn(`Failed to add block ${block?.id || blockId || 'Unknown'} image to PDF, using text fallback`);
          // Add text fallback for failed blocks
          const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'}`;
          const fallbackHeight = addTextFallback(pdf, blockText, leftMargin, cursorY, contentWidth);
          cursorY += fallbackHeight;
        }
      } catch (blockError) {
        console.error(`Error processing block ${block?.id || blockId || 'Unknown'}:`, blockError);
        // Add text fallback for completely failed blocks
        const blockText = el.textContent || `Block ${block?.id || blockId || 'Unknown'} (Error: ${blockError instanceof Error ? blockError.message : 'Unknown error'})`;
        const fallbackHeight = addTextFallback(pdf, blockText, 0, cursorY, pageWidth);
        cursorY += fallbackHeight + 20;
      }
    }

    // ULTRA-COMPREHENSIVE bookmarks/outline for MAXIMUM navigation (interactivity)
    const bookmarkMap = new Map<string, number>(); // Track page numbers for each block
    
    // Get total pages after all content is added
    const totalPages = pdf.getNumberOfPages();
    
    try {
      const outline = (pdf as any).outline;
      if (outline) {
        // Add cover page bookmark
        const coverBookmark = (pdf as any).outline.add(null, 'Cover Page', { 
          pageNumber: 1,
          top: 0,
          left: 0,
          zoom: 'FitH'
        });
        
        // Add main content bookmark (starts on page 2)
        const contentStartPage = useHeaderPage ? 2 : 1;
        const mainBookmark = (pdf as any).outline.add(null, 'Report Content', { 
          pageNumber: contentStartPage,
          top: 0,
          left: 0,
          zoom: 'FitH'
        });
        
        // Add detailed bookmarks for each major section with proper page links
        let pageCounter = contentStartPage;
        blocks.forEach((block, index) => {
          if (block.type && block.type !== 'pageBreak' && index < 30) {
            try {
              // Calculate page number based on content flow
              const estimatedPage = Math.max(contentStartPage, Math.min(pageCounter, totalPages));
              bookmarkMap.set(block.id, estimatedPage);
              
              // Create bookmark with proper navigation
              (pdf as any).outline.add(mainBookmark, block.type || `Section ${index + 1}`, { 
                pageNumber: estimatedPage,
                top: 0, // Always start at top of page
                left: 0,
                zoom: 'FitH'
              });
              
              // Increment page counter for next section
              if (index > 0 && index % 3 === 0) {
                pageCounter++;
              }
            } catch (e) {
              // Skip if bookmark creation fails
            }
          }
        });
      }
    } catch (e) {
      // Outline not critical, continue
      console.log('Could not add outline:', e);
    }
    
    // Add interactive hyperlinks and annotations AFTER all content is added
    try {
      // COVER PAGE: Only header, NO other content (TOC removed per user request)
      // Navigation links between pages
      for (let pageNum = 2; pageNum <= totalPages; pageNum++) {
        pdf.setPage(pageNum);
        
        // Add "Back to Cover" link at top
        try {
          (pdf as any).link(leftMargin, 5, leftMargin + 100, 15, {
            page: 1,
            top: 0,
            left: 0
          });
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(59, 130, 246);
          pdf.text('← Back to Cover', leftMargin, 12);
        } catch (e) {
          // Skip if link fails
        }
      }
    } catch (e) {
      console.log('Could not add interactive links:', e);
    }
    
    // Add page numbers to all pages (except cover page) for better interactivity and navigation
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      pdf.setPage(pageNum);
      // Skip footer on cover page (page 1) if header page exists
      if (!(useHeaderPage && pageNum === 1)) {
        addPageFooter(pageNum, totalPages);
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
    if (cursorY <= 0) {
      // No content was added, add a fallback message
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text('Financial Report', 40, 40);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 100, 100);
      pdf.text('Report content could not be generated. Please check your data and try again.', 40, 80);
      pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 40, 120);
    }

    // Apply final PDF compression
    try {
      // Set compression level for final output
      (pdf as any).setCompression('FAST');

      // Optimize PDF for web delivery
      const pdfOutput = pdf.output('blob');

      // Create download link for compressed PDF
      const url = URL.createObjectURL(pdfOutput);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      console.log('Compressed PDF saved successfully');
    } catch (saveError) {
      console.error('Failed to save compressed PDF, using standard save:', saveError);
      // Fallback to standard save
      try {
        pdf.save(filename);
        console.log('PDF saved successfully with standard method');
      } catch (fallbackSaveError) {
        console.error('Even fallback save failed:', fallbackSaveError);
        throw new Error(`PDF generation failed: ${fallbackSaveError instanceof Error ? fallbackSaveError.message : 'Unknown save error'}`);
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
  } finally {
    // Always clean up the clone container
    if (cloneContainer.parentNode) {
      cloneContainer.parentNode.removeChild(cloneContainer);
    }
  }
}