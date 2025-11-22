import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface Block {
  id: string;
  type: string;
  [key: string]: any;
}

export interface GeneratePDFOptions {
  elementRef: React.RefObject<HTMLElement | null>;
  blocks: Block[];
  filename?: string;
  companyName?: string;
  reportTitle?: string;
  reportSubtitle?: string;
  reportDate?: string;
  useHeaderPage?: boolean;
  quality?: 'standard' | 'high' | 'ultra';
  enableInteractivity?: boolean;
  onProgress?: (progress: number, status: string) => void;
}

/**
 * Modern, Interactive PDF Generator with Enhanced Quality
 * 
 * Features:
 * - Ultra-high quality rendering with optimized html2canvas
 * - Progressive rendering for better performance
 * - Interactive elements (hyperlinks, bookmarks, annotations)
 * - Smart image compression
 * - Better error handling and fallbacks
 * - Professional cover page design
 * - Responsive layout handling
 */

// Progress tracking
class ProgressTracker {
  private totalSteps: number;
  private currentStep: number = 0;
  private onProgress?: (progress: number, status: string) => void;

  constructor(totalSteps: number, onProgress?: (progress: number, status: string) => void) {
    this.totalSteps = totalSteps;
    this.onProgress = onProgress;
  }

  update(step: number, status: string) {
    this.currentStep = step;
    const progress = Math.round((step / this.totalSteps) * 100);
    if (this.onProgress) {
      this.onProgress(progress, status);
    }
    console.log(`[PDF Generation] ${progress}% - ${status}`);
  }

  increment(status: string) {
    this.currentStep++;
    this.update(this.currentStep, status);
  }
}

// Quality presets
const QUALITY_PRESETS = {
  standard: {
    scale: 2,
    quality: 0.85,
    compression: 'medium',
  },
  high: {
    scale: 3,
    quality: 0.92,
    compression: 'high',
  },
  ultra: {
    scale: 4,
    quality: 0.98,
    compression: 'maximum',
  },
} as const;

/**
 * Optimized canvas creation with retry logic
 */
async function createOptimizedCanvas(
  element: HTMLElement,
  options: { scale: number; quality: number; compression: string },
  retries: number = 3
): Promise<HTMLCanvasElement> {
  const { scale } = options;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      // Wait for element to stabilize
      await new Promise(resolve => setTimeout(resolve, 100 * attempt));

      // Force layout recalculation
      element.offsetHeight;
      
      // Ensure all images and fonts are loaded
      await waitForResources(element);

      const canvas = await html2canvas(element, {
        scale,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        imageTimeout: 60000,
        removeContainer: true,
        foreignObjectRendering: true,
        onclone: (clonedDoc, element) => {
          // Ensure all elements are visible
          const clonedElement = clonedDoc.querySelector(`[data-block-id="${element.getAttribute('data-block-id')}"]`);
          if (clonedElement) {
            makeElementVisible(clonedElement as HTMLElement);
          }
        },
      });

      if (canvas && canvas.width > 0 && canvas.height > 0) {
        return canvas;
      }
    } catch (error) {
      console.warn(`Canvas creation attempt ${attempt} failed:`, error);
      if (attempt === retries) {
        throw new Error(`Failed to create canvas after ${retries} attempts: ${error}`);
      }
    }
  }

  throw new Error('Failed to create canvas');
}

/**
 * Wait for all resources (images, fonts) to load
 */
async function waitForResources(element: HTMLElement, timeout: number = 10000): Promise<void> {
  const images = Array.from(element.querySelectorAll('img'));
  const promises: Promise<void>[] = images.map(
    img =>
      new Promise((resolve, reject) => {
        if (img.complete) {
          resolve();
          return;
        }
        const timer = setTimeout(() => reject(new Error('Image load timeout')), timeout);
        img.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(); // Resolve anyway, don't block on broken images
        };
      })
  );

  // Wait for fonts to load
  if (document.fonts && document.fonts.ready) {
    promises.push(document.fonts.ready.then(() => {}));
  }

  try {
    await Promise.all(promises);
  } catch (error) {
    console.warn('Some resources failed to load, continuing anyway:', error);
  }
}

/**
 * Make element and all children visible
 */
function makeElementVisible(element: HTMLElement): void {
  element.style.visibility = 'visible';
  element.style.opacity = '1';
  element.style.display = '';
  
  const children = element.querySelectorAll('*');
  children.forEach(child => {
    const el = child as HTMLElement;
    el.style.visibility = 'visible';
    el.style.opacity = '1';
  });
}

/**
 * Smart image compression
 */
function compressImage(canvas: HTMLCanvasElement, quality: number, format: 'JPEG' | 'PNG' = 'JPEG'): string {
  try {
    if (format === 'PNG') {
      return canvas.toDataURL('image/png');
    }
    
    // Use JPEG with quality setting
    return canvas.toDataURL('image/jpeg', quality);
  } catch (error) {
    console.warn('Image compression failed, using fallback:', error);
    return canvas.toDataURL('image/png');
  }
}

/**
 * Create professional cover page
 */
function createCoverPage(
  pdf: jsPDF,
  companyName: string,
  reportTitle: string,
  reportSubtitle?: string,
  reportDate?: string
): void {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Generous top margin - content starts down from top
  const topMargin = 120;
  
  // Logo dimensions
  const logoSize = 60;
  
  // Font sizes
  const titleFontSize = 28;
  const periodFontSize = 14;
  
  // Spacing values
  const logoToTitleSpacing = 50;
  const titleToPeriodSpacing = 40;
  
  // Calculate line heights
  pdf.setFontSize(titleFontSize);
  const titleLineHeight = titleFontSize * 1.3;
  
  pdf.setFontSize(periodFontSize);
  const periodLineHeight = periodFontSize * 1.4;
  const periodBoxPadding = 12;
  const periodBoxHeight = periodLineHeight + (periodBoxPadding * 2);

  // Start Y position - generous top margin
  let currentY = topMargin;

  // LOGO - CENTERED horizontally at top
  const logoX = (pageWidth - logoSize) / 2;
  const logoY = currentY;
  
  // Draw stylized logo (dark blue square with teal 'S' shape)
  // Dark blue square background
  pdf.setFillColor(30, 64, 175); // Dark blue
  pdf.roundedRect(logoX, logoY, logoSize, logoSize, 3, 3, 'F');
  
  // Teal 'S' shape (simplified as geometric shapes)
  pdf.setFillColor(20, 184, 166); // Teal color
  // Upper horizontal rectangle
  pdf.roundedRect(logoX + 8, logoY + 10, logoSize - 16, 8, 2, 2, 'F');
  // Lower L-shaped segment
  pdf.roundedRect(logoX + 8, logoY + 30, logoSize - 16, 8, 2, 2, 'F');
  pdf.roundedRect(logoX + 8, logoY + 38, 20, logoSize - 46, 2, 2, 'F');

  // REPORT TITLE - CENTERED below logo
  currentY += logoSize + logoToTitleSpacing;
  pdf.setFontSize(titleFontSize);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  const titleWidth = pdf.getTextWidth(reportTitle);
  pdf.text(reportTitle, (pageWidth - titleWidth) / 2, currentY);

  // PERIOD BOX - CENTERED below title
  currentY += titleLineHeight + titleToPeriodSpacing;
  
  // Format period text - extract month and year from reportDate
  let periodText = '';
  if (reportDate) {
    // Try to parse the date string and extract month and year
    const dateObj = new Date(reportDate);
    if (!isNaN(dateObj.getTime())) {
      periodText = dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long'
      });
    } else {
      // If it's already formatted, use it as is
      periodText = reportDate;
    }
  } else {
    periodText = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long'
    });
  }
  const periodLabel = `Period: ${periodText}`;
  
  pdf.setFontSize(periodFontSize);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100); // Gray text
  
  // Calculate period box width
  const periodTextWidth = pdf.getTextWidth(periodLabel);
  const periodBoxWidth = periodTextWidth + (periodBoxPadding * 2);
  const periodBoxX = (pageWidth - periodBoxWidth) / 2;
  
  // Draw light gray rounded box
  pdf.setFillColor(240, 240, 240); // Light gray background
  pdf.setDrawColor(220, 220, 220); // Light gray border
  pdf.setLineWidth(0.5);
  pdf.roundedRect(periodBoxX, currentY - periodBoxHeight + periodBoxPadding, periodBoxWidth, periodBoxHeight, 4, 4, 'FD');
  
  // Draw period text inside box
  pdf.setTextColor(100, 100, 100);
  pdf.text(periodLabel, periodBoxX + periodBoxPadding, currentY - periodBoxPadding);
  
  // Draw dashed underline for the date part (simulated)
  const datePartStart = periodBoxX + periodBoxPadding + pdf.getTextWidth('Period: ');
  const datePartWidth = pdf.getTextWidth(periodText);
  pdf.setLineWidth(0.5);
  pdf.setDrawColor(150, 150, 150);
  // Draw dashed line (simulated with small segments)
  const dashLength = 3;
  const dashGap = 2;
  let dashX = datePartStart;
  while (dashX < datePartStart + datePartWidth) {
    pdf.line(dashX, currentY + 2, Math.min(dashX + dashLength, datePartStart + datePartWidth), currentY + 2);
    dashX += dashLength + dashGap;
  }
}

/**
 * Add interactive elements to PDF
 */
function addInteractiveElements(
  pdf: jsPDF,
  totalPages: number,
  useHeaderPage: boolean,
  leftMargin: number,
  rightMargin: number
): void {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Set viewer preferences for maximum interactivity
  (pdf as any).setViewerPreferences({
    HideToolbar: false,
    HideMenubar: false,
    HideWindowUI: false,
    FitWindow: true,
    CenterWindow: true,
    DisplayDocTitle: true,
    NonFullScreenPageMode: 'UseOutlines',
    Direction: 'L2R',
    PrintScaling: 'AppDefault',
    PageMode: 'UseOutlines',
    PageLayout: 'SinglePage',
    OpenAction: {
      Type: 'GoTo',
      S: 'XYZ',
      D: [0, pageHeight, null],
      NewWindow: false,
    },
  });

  // Add bookmarks/outline
  try {
    const outline = (pdf as any).outline;
    if (outline) {
      outline.add(null, 'Cover Page', {
        pageNumber: 1,
        top: 0,
        left: 0,
        zoom: 'FitH',
      });

      if (totalPages > 1) {
        const contentStartPage = useHeaderPage ? 2 : 1;
        const mainBookmark = outline.add(null, 'Report Content', {
          pageNumber: contentStartPage,
          top: 0,
          left: 0,
          zoom: 'FitH',
        });

        // Add page navigation links
        for (let pageNum = contentStartPage; pageNum <= totalPages; pageNum++) {
          pdf.setPage(pageNum);
          
          // Add "Back to Cover" link
          try {
            (pdf as any).link(leftMargin, 5, leftMargin + 100, 15, {
              page: 1,
              top: 0,
              left: 0,
            });
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            pdf.setTextColor(59, 130, 246);
            pdf.text('← Back to Cover', leftMargin, 12);
          } catch (e) {
            // Skip if link fails
          }
        }
      }
    }
  } catch (e) {
    console.warn('Could not add interactive elements:', e);
  }
}

/**
 * Add page footer with page numbers
 */
function addPageFooter(
  pdf: jsPDF,
  pageNum: number,
  totalPages: number,
  companyName: string,
  leftMargin: number,
  rightMargin: number,
  skipFooter: boolean = false
): void {
  if (skipFooter) return;

  const pageWidth = pdf.internal.pageSize.getWidth();
  const footerY = pdf.internal.pageSize.getHeight() - 20;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(120, 120, 120);

  // Page number (centered)
  const pageText = `Page ${pageNum} of ${totalPages}`;
  const pageTextWidth = pdf.getTextWidth(pageText);
  pdf.text(pageText, (pageWidth - pageTextWidth) / 2, footerY);

  // Company name (left)
  if (companyName) {
    pdf.text(companyName, leftMargin, footerY);
  }

  // Date (right)
  const dateText = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const dateTextWidth = pdf.getTextWidth(dateText);
  pdf.text(dateText, pageWidth - rightMargin - dateTextWidth, footerY);
}

/**
 * Split large content across multiple pages
 */
async function splitContentAcrossPages(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  imgData: string,
  imgWidth: number,
  imgHeight: number,
  startY: number,
  pageWidth: number,
  pageHeight: number,
  leftMargin: number,
  rightMargin: number,
  bottomMargin: number,
  blockId: string,
  applyPageBackground: () => void
): Promise<number> {
  const availableWidth = pageWidth - leftMargin - rightMargin;
  const chunks: Array<{ startY: number; height: number }> = [];
  
  let remainingHeight = imgHeight;
  let currentStartY = 0;
  const maxChunkHeight = pageHeight - startY - bottomMargin - 30;

  // First chunk
  if (remainingHeight > maxChunkHeight) {
    chunks.push({ startY: 0, height: maxChunkHeight });
    currentStartY = maxChunkHeight;
    remainingHeight -= maxChunkHeight;
  }

  // Subsequent chunks
  const subsequentMaxHeight = pageHeight - bottomMargin - 30;
  while (remainingHeight > 0) {
    const chunkHeight = Math.min(remainingHeight, subsequentMaxHeight);
    chunks.push({ startY: currentStartY, height: chunkHeight });
    currentStartY += chunkHeight;
    remainingHeight -= chunkHeight;
  }

  if (chunks.length === 0) {
    chunks.push({ startY: 0, height: imgHeight });
  }

  let currentY = startY;
  const scale = canvas.width / imgWidth;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    if (i > 0) {
      // Add separator
      pdf.setLineWidth(2);
      pdf.setDrawColor(100, 100, 100);
      const separatorY = pageHeight - bottomMargin - 20;
      pdf.line(leftMargin, separatorY, pageWidth - rightMargin, separatorY);

      pdf.addPage();
      applyPageBackground();
      currentY = 0;
    }

    // Create chunk canvas
    const chunkCanvas = document.createElement('canvas');
    chunkCanvas.width = Math.min(canvas.width, 1200);
    const chunkScale = chunkCanvas.width / canvas.width;
    chunkCanvas.height = chunk.height * scale * chunkScale;

    const ctx = chunkCanvas.getContext('2d');
    if (!ctx) continue;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      canvas,
      0, chunk.startY * scale,
      canvas.width, chunk.height * scale,
      0, 0,
      chunkCanvas.width, chunkCanvas.height
    );

    const chunkData = compressImage(chunkCanvas, 0.95);
    const imageX = leftMargin + (availableWidth - imgWidth) / 2;
    const imageFormat = chunkData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

    pdf.addImage(chunkData, imageFormat, imageX, currentY, imgWidth, chunk.height);
    currentY += chunk.height;

    if (i < chunks.length - 1) {
      currentY += 10; // Small spacing between chunks
    }
  }

  return currentY;
}

/**
 * Main PDF generation function
 * This can be used as a drop-in replacement for the standard generatePDF
 */
export async function generateAdvancedPDF({
  elementRef,
  blocks,
  filename = 'report.pdf',
  companyName = 'Your Company',
  reportTitle = 'Financial Report',
  reportSubtitle,
  reportDate,
  useHeaderPage = true,
  quality = 'high',
  enableInteractivity = true,
  onProgress,
}: GeneratePDFOptions): Promise<void> {
  const root = elementRef.current;
  if (!root) {
    throw new Error('No element found to generate PDF from.');
  }

  const progress = new ProgressTracker(10, onProgress);
  progress.update(0, 'Initializing PDF generation...');

  // Quality settings
  const qualitySettings = QUALITY_PRESETS[quality];

  // Clone element
  progress.increment('Preparing document structure...');
  const clonedRoot = root.cloneNode(true) as HTMLElement;
  clonedRoot.id = 'pdf-clone-root';

  const cloneContainer = document.createElement('div');
  cloneContainer.style.position = 'absolute';
  cloneContainer.style.left = '-9999px';
  cloneContainer.style.top = '0';
  cloneContainer.style.width = '1100px';
  cloneContainer.appendChild(clonedRoot);
  document.body.appendChild(cloneContainer);

  // Apply PDF-specific styles
  clonedRoot.classList.add('pdf-generation');
  const pdfStyles = document.createElement('style');
  pdfStyles.id = 'pdf-capture-styles';
  pdfStyles.textContent = `
    .pdf-generation * {
      visibility: visible !important;
      opacity: 1 !important;
    }
    .pdf-generation .react-grid-layout {
      position: static !important;
      width: 100% !important;
    }
    .pdf-generation .react-grid-item {
      position: static !important;
      transform: none !important;
      width: 100% !important;
      height: auto !important;
    }
    .pdf-generation [data-block-id] {
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }
  `;
  document.head.appendChild(pdfStyles);

  // Wait for layout to stabilize
  await new Promise(resolve => setTimeout(resolve, 500));
  clonedRoot.offsetHeight;

  progress.increment('Creating PDF document...');

  // Initialize PDF
  const pdf = new jsPDF({
    unit: 'pt',
    format: 'a4',
    compress: true,
    precision: 16,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const leftMargin = 20;
  const rightMargin = 20;
  const topMargin = 0;
  const bottomMargin = 25;
  const contentWidth = pageWidth - leftMargin - rightMargin;

  // Create cover page
  if (useHeaderPage) {
    progress.increment('Creating cover page...');
    createCoverPage(pdf, companyName, reportTitle, reportSubtitle, reportDate);
    pdf.addPage();
  }

  // Find all block elements
  progress.increment('Processing content blocks...');
  const blockElements = clonedRoot.querySelectorAll<HTMLElement>('[data-block-id]');
  const elements: HTMLElement[] = [];
  
  blockElements.forEach(el => {
    const blockId = el.getAttribute('data-block-id');
    if (blockId && blocks.some(b => b.id === blockId)) {
      elements.push(el);
    }
  });

  // Process each block
  let cursorY = topMargin;
  const applyPageBackground = () => {
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  applyPageBackground();

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const blockId = el.getAttribute('data-block-id');
    
    progress.update(
      Math.min(90, 50 + (i / elements.length) * 40),
      `Processing block ${i + 1} of ${elements.length}...`
    );

    try {
      // Create canvas
      const canvas = await createOptimizedCanvas(el, qualitySettings);
      
      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        console.warn(`Skipping empty canvas for block ${blockId}`);
        continue;
      }

      // Get image data
      const imgData = compressImage(canvas, qualitySettings.quality);
      const props = pdf.getImageProperties(imgData);
      
      if (!props || props.width <= 0 || props.height <= 0) {
        console.warn(`Invalid image properties for block ${blockId}`);
        continue;
      }

      // Calculate dimensions
      const availableWidth = contentWidth * 0.92; // 92% for safety margin
      let imgWidth: number;
      let imgHeight: number;

      if (props.width > availableWidth) {
        const ratio = availableWidth / props.width;
        imgWidth = availableWidth;
        imgHeight = props.height * ratio;
      } else {
        // Scale up small content for better visibility
        const scaleFactor = Math.min(1.5, availableWidth / props.width);
        imgWidth = props.width * scaleFactor;
        imgHeight = props.height * scaleFactor;
        
        if (imgWidth > availableWidth) {
          const ratio = availableWidth / imgWidth;
          imgWidth = availableWidth;
          imgHeight *= ratio;
        }
      }

      // Check if content fits on current page
      const availableHeight = pageHeight - cursorY - bottomMargin;
      const needsNewPage = imgHeight > availableHeight && cursorY > topMargin + 50;

      if (needsNewPage) {
        // Add separator
        pdf.setLineWidth(2);
        pdf.setDrawColor(100, 100, 100);
        const separatorY = pageHeight - bottomMargin - 20;
        pdf.line(leftMargin, separatorY, pageWidth - rightMargin, separatorY);

        pdf.addPage();
        applyPageBackground();
        cursorY = topMargin;
      }

      // Check if content needs splitting
      if (imgHeight > pageHeight - cursorY - bottomMargin - 30) {
        cursorY = await splitContentAcrossPages(
          pdf,
          canvas,
          imgData,
          imgWidth,
          imgHeight,
          cursorY,
          pageWidth,
          pageHeight,
          leftMargin,
          rightMargin,
          bottomMargin,
          blockId || 'unknown',
          applyPageBackground
        );
      } else {
        // Add content to current page
        const imageX = leftMargin + (contentWidth - imgWidth) / 2;
        const imageFormat = imgData.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
        
        pdf.addImage(imgData, imageFormat, imageX, cursorY, imgWidth, imgHeight);
        cursorY += imgHeight + 20; // Spacing after block
      }

      // Add separator after block if there's space
      if (cursorY + 30 < pageHeight - bottomMargin) {
        pdf.setLineWidth(1);
        pdf.setDrawColor(200, 200, 200);
        pdf.line(leftMargin, cursorY - 10, pageWidth - rightMargin, cursorY - 10);
      }
    } catch (error) {
      console.error(`Error processing block ${blockId}:`, error);
      // Continue with next block
    }
  }

  // Add interactive elements
  if (enableInteractivity) {
    progress.increment('Adding interactive features...');
    const totalPages = pdf.getNumberOfPages();
    addInteractiveElements(pdf, totalPages, useHeaderPage || false, leftMargin, rightMargin);
  }

  // Add footers
  progress.increment('Adding page footers...');
  const totalPages = pdf.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    pdf.setPage(pageNum);
    const skipFooter = useHeaderPage && pageNum === 1;
    addPageFooter(pdf, pageNum, totalPages, companyName, leftMargin, rightMargin, skipFooter);
  }

  // Cleanup
  progress.increment('Finalizing PDF...');
  document.body.removeChild(cloneContainer);
  pdfStyles.remove();

  // Save PDF
  progress.update(100, 'PDF generation complete!');
  pdf.save(filename);

  console.log(`PDF generated successfully: ${filename}`);
}
