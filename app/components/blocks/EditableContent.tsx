import React, { useState, useEffect, useRef } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Edit3, Save } from 'lucide-react'
import RichTextEditor from '@/app/components/blocks/RichTextEditor'

interface EditableContentProps {
  initialValue: string
  onSave: (value: string) => void
  multiline?: boolean
  className?: string
  isTitle?: boolean
  showEditButton?: boolean
  richText?: boolean
  loggedIn?: boolean
  canEdit?: boolean
}



const EditableContent: React.FC<EditableContentProps> = ({ 
  canEdit,
  initialValue, 
  onSave, 
  multiline = false, 
  className = "",
  isTitle = false,
  showEditButton = true,
  richText = false,
  loggedIn = true
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [value, setValue] = useState(initialValue)
  const ref = useRef<HTMLDivElement>(null);
  const [isPdfMode, setIsPdfMode] = useState(false);

  useEffect(() => {
    if (ref.current) {
      // Check if the component or any of its ancestors are in PDF generation mode
      const pdfRoot = ref.current.closest('.pdf-generation');
      setIsPdfMode(!!pdfRoot);
    }
  }, []);

  // Sync local state when initialValue changes
  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  const handleSave = () => {
    onSave(value)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setValue(initialValue)
    setIsEditing(false)
  }

  const handleContentClick = (e: React.MouseEvent) => {
    if (loggedIn && !isPdfMode) {
      e.preventDefault()
      e.stopPropagation()
      e.nativeEvent.stopImmediatePropagation()
      setIsEditing(true)
    }
  }

  const handleContentMouseDown = (e: React.MouseEvent) => {
    if (loggedIn && !isPdfMode) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // Helper function to strip HTML tags for PDF generation
  const stripHtmlTags = (html: string): string => {
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  }

  const shouldUseHtml = richText && !isPdfMode;

  if (isEditing && !isPdfMode) {
    return (
      <div className="space-y-3 w-full react-grid-no-drag">
        {richText ? (
          <RichTextEditor
            value={value}
            onChange={setValue}
            className={className}
          />
        ) : multiline ? (
          <Textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={`${className} min-h-[100px]`}
            rows={multiline ? 6 : 1}
            autoFocus
          />
        ) : (
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={className}
            autoFocus
          />
        )}
        <div className="flex gap-2 justify-start react-grid-no-drag">
          <Button
            size="sm"
            className="react-grid-no-drag"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              e.nativeEvent.stopImmediatePropagation()
              handleSave()
            }}
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            <Save className="w-3 h-3 mr-1" />
            Save
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="react-grid-no-drag"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              e.nativeEvent.stopImmediatePropagation()
              handleCancel()
            }}
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            Cancel
          </Button>
        </div>
      </div>
    )
  }

  // For titles, use inline-flex to make the container fit the content width
  if (isTitle) {
    return (
      <div ref={ref} className="group/editable inline-flex items-center gap-1">
        <div
          className={`${className} ${multiline ? 'whitespace-pre-wrap' : ''} ${loggedIn && !isPdfMode ? 'cursor-pointer hover:bg-muted hover:bg-opacity-50 transition-colors duration-200' : ''} ${multiline ? 'p-2 rounded' : 'p-1 rounded'} ${isTitle && !multiline ? 'min-h-[2rem]' : ''} ${loggedIn && !isPdfMode ? 'pr-6' : ''} react-grid-no-drag`}
          onClick={handleContentClick}
          onMouseDown={handleContentMouseDown}
          title={loggedIn && !isPdfMode ? "Click to edit" : ""}
          dangerouslySetInnerHTML={shouldUseHtml ? { __html: value } : undefined}
        >
          {richText ? (shouldUseHtml ? null : stripHtmlTags(value)) : value}
        </div>
        {showEditButton && loggedIn && !isPdfMode && (
          <Button
            size="sm"
            variant="ghost"
            className="h-5 w-5 p-0 bg-background/80 dark:bg-background/80 hover:bg-background dark:hover:bg-background border border-border shadow-sm opacity-0 group-hover/editable:opacity-100 react-grid-no-drag"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              e.nativeEvent.stopImmediatePropagation()
              setIsEditing(true)
            }}
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            title="Edit this content"
          >
            <Edit3 className="w-3 h-3" />
          </Button>
        )}
      </div>
    )
  }

  // For regular content, use full width
  return (
    <div ref={ref} className="group/editable relative w-full">
      <div
        className={`${className} ${multiline ? 'whitespace-pre-wrap' : ''} ${loggedIn && !isPdfMode ? 'cursor-pointer hover:bg-muted hover:bg-opacity-50 transition-colors duration-200' : ''} ${multiline ? 'p-2 rounded' : 'p-1 rounded'} ${isTitle && !multiline ? 'min-h-[2rem]' : ''} ${loggedIn && !isPdfMode ? 'pr-6' : ''} react-grid-no-drag`}
        onClick={handleContentClick}
        onMouseDown={handleContentMouseDown}
        title={loggedIn && !isPdfMode ? "Click to edit" : ""}
        dangerouslySetInnerHTML={shouldUseHtml ? { __html: value } : undefined}
      >
        {richText ? (shouldUseHtml ? null : stripHtmlTags(value)) : value}
      </div>
      {showEditButton && loggedIn && !isPdfMode && (
        <Button
          size="sm"
          variant="ghost"
          className="absolute top-1/2 -translate-y-1/2 right-1 h-5 w-5 p-0 bg-background/80 dark:bg-background/80 hover:bg-background dark:hover:bg-background border border-border shadow-sm opacity-0 group-hover/editable:opacity-100 react-grid-no-drag"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            e.nativeEvent.stopImmediatePropagation()
            setIsEditing(true)
          }}
          onMouseDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
          title="Edit this content"
        >
          <Edit3 className="w-3 h-3" />
        </Button>
      )}
    </div>
  )
}

export default EditableContent 