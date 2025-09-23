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

// Helper function to safely add images to PDF with forced compression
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
      scale: 3, // Maximum resolution for ultra-crisp text
      useCORS: true,
      allowTaint: true,
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
      backgroundColor: null,
      logging: false,
      imageTimeout: 15000,
      removeContainer: true,
      foreignObjectRendering: false,
      width: minWidth,
      height: minHeight,
      dpi: 300, // High DPI for crisp text
      pixelRatio: 3, // Ultra high resolution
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

    // Apply bicubic interpolation for text sharpness
    ctx.textRenderingOptimization = 'optimizeQuality';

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

// Function to find good split points for tables to avoid cutting rows
function findTableSplitPoint(canvas: HTMLCanvasElement, targetHeight: number, isTable: boolean): number {
  if (!isTable) {
    return targetHeight; // For non-tables, use exact height
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return targetHeight;
  }

  try {
    const maxHeight = Math.min(targetHeight * 1.5, canvas.height);

    // Look for whitespace/spacing that indicates row boundaries
    const searchRange = 40; // pixels to search around target
    const searchStart = Math.max(0, targetHeight - searchRange);
    const searchEnd = Math.min(maxHeight, targetHeight + searchRange);

    let bestSplitPoint = targetHeight;
    let bestScore = 0;

    // Sample rows to find whitespace patterns (row separators)
    for (let y = searchEnd; y >= searchStart; y -= 2) { // Check every 2px for performance
      let whitespaceScore = 0;
      let sampleCount = 0;

      // Sample across the width to detect row separators
      for (let x = 20; x < canvas.width - 20; x += 15) { // Sample every 15px
        try {
          const imageData = ctx.getImageData(x, y, 1, 1);
          const [r, g, b, a] = imageData.data;

          if (a > 0) {
            sampleCount++;
            // Look for light colors (whitespace/background)
            const brightness = (r + g + b) / 3;
            if (brightness > 200) { // Light colors
              whitespaceScore++;
            }
          }
        } catch (e) {
          // Skip if we can't read this pixel
        }
      }

      // Calculate score based on whitespace percentage
      if (sampleCount > 0) {
        const whitespacePercentage = whitespaceScore / sampleCount;

        // Prefer rows with high whitespace (row separators)
        if (whitespacePercentage > 0.7 && whitespacePercentage > bestScore) {
          bestScore = whitespacePercentage;
          bestSplitPoint = y;
        }
      }
    }

    // If we found a good split point, use it
    if (bestScore > 0.7) {
      console.log(`Found table row boundary at ${bestSplitPoint}px (whitespace: ${Math.round(bestScore * 100)}%)`);
      return bestSplitPoint;
    }

    // Fallback: Round to nearest multiple of typical row height (25-30px)
    const estimatedRowHeight = 28;
    const roundedHeight = Math.round(targetHeight / estimatedRowHeight) * estimatedRowHeight;
    const adjustedHeight = Math.max(roundedHeight, targetHeight - 15); // Don't go too far back

    console.log(`Using estimated row boundary at ${adjustedHeight}px (estimated ${estimatedRowHeight}px rows)`);
    return adjustedHeight;

  } catch (error) {
    console.warn('Error finding table split point:', error);
    return targetHeight;
  }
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
  bottomMargin: number = 20
): Promise<number> {
  try {
    console.log(`Starting content splitting for block: ${blockId} (Table: ${isTable}, Chart: ${isChart})`);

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

    // First chunk uses available space on current page
    if (remainingContentHeight > 0) {
      const targetFirstHeight = Math.min(firstChunkHeight, remainingContentHeight);
      // For tables, find a good split point to avoid cutting rows
      const actualFirstHeight = findTableSplitPoint(canvas, targetFirstHeight, isTable);
      chunks.push({startY: currentStartY, height: actualFirstHeight});
      currentStartY += actualFirstHeight;
      remainingContentHeight -= actualFirstHeight;
    }

    // Subsequent chunks use optimal page height
    while (remainingContentHeight > 0) {
      const targetChunkHeight = Math.min(subsequentChunkHeight, remainingContentHeight);
      // For tables, find a good split point to avoid cutting rows
      const actualChunkHeight = findTableSplitPoint(canvas, currentStartY + targetChunkHeight, isTable) - currentStartY;

      // Ensure we don't create negative or zero height chunks
      const finalChunkHeight = Math.max(Math.min(actualChunkHeight, remainingContentHeight), 50);

      chunks.push({startY: currentStartY, height: finalChunkHeight});
      currentStartY += finalChunkHeight;
      remainingContentHeight -= finalChunkHeight;
    }

    console.log(`Splitting ${isTable ? 'table' : isChart ? 'chart' : 'content'} into ${chunks.length} chunks:`,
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

      // If this is not the first chunk, add a new page with proper top padding
      if (chunkIndex > 0) {
        pdf.addPage();
        applyPageBackground();
        currentY = topMargin; // Use top margin for new pages
      }

      // Add the chunk to the PDF
      const imageFormat = chunkDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      if (safeAddImage(pdf, chunkDataUrl, imageFormat, leftMargin, currentY, imgWidth, actualChunkHeight)) {
        console.log(`Added chunk ${chunkIndex + 1}/${chunks.length} for block ${blockId}`);
        currentY += actualChunkHeight;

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
    safeAddImage(pdf, imgData, imageFormat, 0, currentY, imgWidth, imgHeight);
    return currentY + imgHeight;
  }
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
        margin-bottom: 20px !important;
        display: block !important;
        width: 100% !important;
        height: auto !important;
        min-height: auto !important;
        max-height: none !important;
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
    const elements: HTMLElement[] = [];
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
      compress: true // Enable PDF compression
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    // Professional margins for better layout - reduced for more content space
    const leftMargin = 20;   // 20pt left margin (reduced from 40pt)
    const rightMargin = 15;  // 15pt right margin (reduced from 30pt)
    const topMargin = 25;    // 25pt top margin (reduced from 50pt)
    const bottomMargin = 20; // 20pt bottom margin (reduced from 40pt)
    const contentWidth = pageWidth - leftMargin - rightMargin;
    const availableHeight = pageHeight - topMargin - bottomMargin;

    if (useHeaderPage) {
      createHeaderPage(pdf, companyName, reportTitle, reportSubtitle, reportDate);
      pdf.addPage();
    }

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

    // Apply background to first page if not using header page
    if (!useHeaderPage) {
      applyPageBackground();
    }

    let cursorY = topMargin;
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const blockId = el.getAttribute('data-block-id');
      let block = blocks.find(b => b.id === blockId);
      const isTitle = blockId === 'title-section';

      // Check if this is a page break element
      const isPageBreak = el.hasAttribute('data-page-break') || block?.type === 'pageBreak';

      if (isPageBreak) {
        // Force a page break by adding a new page
        try {
          pdf.addPage();

          // Apply background color to new page
          applyPageBackground();

          cursorY = topMargin;

          // Add a visual indicator for the page break if there's a label
          if (block?.type === 'pageBreak' && (block as any).label) {
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'italic');
            pdf.setTextColor(150, 150, 150);
            pdf.text((block as any).label, 0, cursorY);
            cursorY += 0;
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

        if (safeAddImage(pdf, imgData, titleImageFormat, titleX, titleY, widthPt, heightPt)) {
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

        // Add a new page after title section to start other content on page 2
        pdf.addPage();
        applyPageBackground();
        cursorY = topMargin;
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
        const shouldMoveToNewPage = availableHeightForBlock < minHeightNeeded && cursorY > topMargin + 50;

        if (shouldMoveToNewPage) {
          // Move to new page for large content
          pdf.addPage();
          applyPageBackground();
          cursorY = topMargin;
          availableHeightForBlock = pageHeight - topMargin - bottomMargin;
        }

        // Use natural dimensions with max width constraint - no scaling
        const maxAllowedWidth = availableWidth * 0.95; // 95% of page width

        // Let content maintain natural size, only constrain if it's too wide
        let imgWidth, imgHeight;

        if (props.width > maxAllowedWidth) {
          // Only scale if content is actually wider than page
          const ratio = maxAllowedWidth / props.width;
          imgWidth = maxAllowedWidth;
          imgHeight = props.height * ratio;
        } else {
          // Use natural dimensions - content should wrap internally
          imgWidth = props.width;
          imgHeight = props.height;
        }

        // Check if content is too tall for remaining space and handle splitting
        const maxAllowedHeight = pageHeight - cursorY - bottomMargin - 30; // Available space minus buffer and proper bottom spacing
        const shouldSplitContent = imgHeight > maxAllowedHeight && maxAllowedHeight > 200; // Only split if we have reasonable space left

        if (shouldSplitContent) {
          console.log(`Content too tall for current page, splitting: ${block?.id || blockId || 'Unknown'}`);

          // Detect if this is a table for better splitting strategy
          const isTable = el.querySelector('table') !== null;
          const isChart = el.querySelector('.recharts-wrapper, .recharts-surface, svg') !== null;

          console.log(`Content type detection - Table: ${isTable}, Chart: ${isChart}`);

          // Split content across multiple pages and get the final cursor position
          cursorY = await handleContentSplitting(pdf, canvas, imgData, imgWidth, imgHeight, cursorY, pageWidth, pageHeight, applyPageBackground, block?.id || blockId || 'Unknown', isTable, isChart, leftMargin, topMargin, bottomMargin);

          // Add natural spacing after split content (like Word document spacing between elements)
          cursorY += 30;
          continue;
        }

        const bufferSpace = 40;
        // Only add a new page if there's already content on the current page
        // If the page is empty (cursorY <= topMargin + 50), allow the content to be placed even if it's large
        if (cursorY + imgHeight + bufferSpace > pageHeight - bottomMargin && cursorY > topMargin + 50) {
          try {
            pdf.addPage();

            // Apply background color to new page
            applyPageBackground();

            cursorY = topMargin;
          } catch (pageError) {
            console.warn(`Failed to add new page for block ${block?.id || blockId || 'Unknown'}:`, pageError);
            cursorY = pageHeight - bottomMargin - imgHeight;
          }
        }

        // Determine the format from the image data
        const imageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

        if (safeAddImage(pdf, imgData, imageFormat, leftMargin, cursorY, imgWidth * 0.99, imgHeight * 0.99)) {
          cursorY += imgHeight;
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
  }
}
