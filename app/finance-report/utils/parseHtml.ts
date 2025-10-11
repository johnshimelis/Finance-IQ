export interface TextSegment {
  content: string
  bold: boolean
  italic: boolean
  underline: boolean
  strikethrough: boolean
}


export function parseHtmlContent(html: string) {
  // First handle lists separately
  const listRegex = /<ul><li>([\s\S]*?)<\/li><\/ul>/g
  const parts = html.split(listRegex)
  
  const result = []
  
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0 && parts[i].trim()) {
      // Regular text content
      const segments = parseTextSegments(parts[i])
      result.push({
        type: 'text',
        segments: segments
      })
    } else if (i % 2 === 1) {
      // List content
      const listItems = parts[i].split('</li><li>')
      result.push({
        type: 'list',
        items: listItems.map(item => item.replace(/<[^>]*>/g, '').trim())
      })
    }
  }
  
  return result
}

export function parseTextSegments(text: string): TextSegment[] {
  const segments: TextSegment[] = []
  
  // If there are no HTML tags, treat as plain text
  if (!/<[^>]*>/.test(text)) {
    segments.push({
      content: text,
      bold: false,
      italic: false,
      underline: false,
      strikethrough: false
    })
    return segments
  }
  
  // Track current formatting state
  let currentState = {
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false
  }
  
  // Split by all formatting tags - including both execCommand tags and manual HTML tags
  const parts = text.split(/(<\/?(?:strong|b|em|i|u|strike|s)>)/g)
  
  for (const part of parts) {
    if (part === '<strong>' || part === '<b>') {
      currentState.bold = true
    } else if (part === '</strong>' || part === '</b>') {
      currentState.bold = false
    } else if (part === '<em>' || part === '<i>') {
      currentState.italic = true
    } else if (part === '</em>' || part === '</i>') {
      currentState.italic = false
    } else if (part === '<u>') {
      currentState.underline = true
    } else if (part === '</u>') {
      currentState.underline = false
    } else if (part === '<strike>' || part === '<s>') {
      currentState.strikethrough = true
    } else if (part === '</strike>' || part === '</s>') {
      currentState.strikethrough = false
    } else if (part && !part.startsWith('<')) {
      // Actual text content
      const cleanContent = part.replace(/<[^>]*>/g, '')
      if (cleanContent) {
        segments.push({
          content: cleanContent,
          bold: currentState.bold,
          italic: currentState.italic,
          underline: currentState.underline,
          strikethrough: currentState.strikethrough
        })
      }
    }
  }
  
  // If no segments were created, add the original text as plain text
  if (segments.length === 0 && text.trim()) {
    segments.push({
      content: text.replace(/<[^>]*>/g, ''),
      bold: false,
      italic: false,
      underline: false,
      strikethrough: false
    })
  }
  
  return segments
} 