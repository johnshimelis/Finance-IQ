/**
 * Clipboard utility with fallback support for browsers that don't support navigator.clipboard
 */

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    // Try the modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
    
    // Fallback for older browsers or non-secure contexts
    return fallbackCopyToClipboard(text)
  } catch (error) {
    console.warn('Modern clipboard API failed, trying fallback:', error)
    return fallbackCopyToClipboard(text)
  }
}

function fallbackCopyToClipboard(text: string): boolean {
  try {
    // Create a temporary textarea element
    const textArea = document.createElement('textarea')
    textArea.value = text
    
    // Make it invisible
    textArea.style.position = 'fixed'
    textArea.style.left = '-999999px'
    textArea.style.top = '-999999px'
    textArea.style.opacity = '0'
    
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    
    // Execute copy command
    const successful = document.execCommand('copy')
    
    // Clean up
    document.body.removeChild(textArea)
    
    return successful
  } catch (error) {
    console.error('Fallback clipboard copy failed:', error)
    return false
  }
}

// Utility function to show user-friendly error messages
export function getClipboardErrorMessage(): string {
  if (!navigator.clipboard) {
    return 'Clipboard is not supported in this browser. Please copy manually.'
  }
  
  if (!window.isSecureContext) {
    return 'Clipboard requires a secure context (HTTPS). Please copy manually.'
  }
  
  return 'Failed to copy to clipboard. Please copy manually.'
} 