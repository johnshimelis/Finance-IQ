import React from 'react'
import { Text, View } from '@react-pdf/renderer'
import { pdfStyles } from '../styles/pdfStyles'

// Define types for the segments
interface TextSegment {
  type: string; // Allow any string as a type
  content?: string;
  items?: string[];
}

/**
 * A helper function to convert HTML-like content into React PDF components
 * This handles basic formatting like bold, italic, and lists
 */
export const renderContent = (content: string, style: any) => {
  if (!content) return null
  
  // Function to create styled Text elements for financial values
  const createStyledFinancialText = (text: string, baseStyle: any) => {
    // Check if text is a financial value (starts with $ or ends with %)
    const isFinancialValue = /^\$|\%$/.test(text);
    const isPercentage = text.endsWith('%');
    const isDollarAmount = text.startsWith('$');
    
    if (!isFinancialValue) {
      return <Text style={baseStyle}>{text}</Text>;
    }

    // Apply specific styling for financial values
    let valueStyle = {...baseStyle};
    
    if (isPercentage) {
      valueStyle = {...valueStyle, color: '#4f46e5'}; // Purple for percentages
    } else if (isDollarAmount) {
      valueStyle = {...valueStyle, color: '#0f766e'}; // Teal for dollar amounts
    }
    
    return <Text style={valueStyle}>{text}</Text>;
  };
  
  // Simple content that doesn't contain HTML tags
  if (!/<[a-z][\s\S]*>/i.test(content)) {
    return createStyledFinancialText(content, style);
  }
  
  // Parse and render content with HTML tags
  const segments: TextSegment[] = [];
  let currentText = '';
  let inTag = false;
  let currentTag = '';
  let tagContent = '';
  
  // Basic HTML tag parsing
  for (let i = 0; i < content.length; i++) {
    const char = content[i]
    
    if (char === '<') {
      if (currentText) {
        segments.push({ type: 'text', content: currentText })
        currentText = ''
      }
      inTag = true
      currentTag = ''
      continue
    }
    
    if (inTag) {
      if (char === '>') {
        inTag = false
        
        if (currentTag.startsWith('/')) {
          // Closing tag
          const tagName = currentTag.substring(1)
          if (tagName === 'ul') {
            segments.push({ type: 'list', items: tagContent.split('<li>').filter(Boolean).map(item => item.replace('</li>', '')) })
            tagContent = ''
          } else if (tagName !== 'li') {
            segments.push({ type: tagName, content: tagContent })
            tagContent = ''
          }
        } else if (currentTag === 'ul' || currentTag === 'strong' || currentTag === 'em') {
          // Opening tag - we'll collect its content
          tagContent = ''
        } else if (currentTag === 'li') {
          // List item - part of the ul content
        } else {
          // Unknown tag, treat as text
          currentText += `<${currentTag}>`
        }
        continue
      }
      currentTag += char
      continue
    }
    
    if (tagContent !== '') {
      tagContent += char
    } else {
      currentText += char
    }
  }
  
  if (currentText) {
    segments.push({ type: 'text', content: currentText })
  }
  
  // Render the parsed segments
  return (
    <Text style={style}>
      {segments.map((segment, index) => {
        switch (segment.type) {
          case 'strong':
            return <Text key={index} style={pdfStyles.bold}>{segment.content}</Text>
          case 'em':
            return <Text key={index} style={pdfStyles.italic}>{segment.content}</Text>
          case 'list':
            return (
              <View key={index} style={pdfStyles.bulletList}>
                {segment.items && segment.items.map((item, itemIndex) => (
                  <View key={itemIndex} style={pdfStyles.bulletItem}>
                    <Text style={pdfStyles.bullet}>• </Text>
                    <Text>{item}</Text>
                  </View>
                ))}
              </View>
            )
          default:
            return <Text key={index}>{segment.content}</Text>
        }
      })}
    </Text>
  )
} 