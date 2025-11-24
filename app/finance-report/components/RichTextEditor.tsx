import React, { useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Bold, Italic, Underline } from 'lucide-react'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  className?: string
}
  
const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, className }) => {
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value
    }
  }, [value])

  const handleCommand = (command: string, commandValue?: string) => {
    // Use document.execCommand for all formatting
    document.execCommand(command, false, commandValue)
    
    if (editorRef.current) {
      const newValue = editorRef.current.innerHTML
      onChange(newValue)
    }
  }

  const handleInput = () => {
    if (editorRef.current) {
      const newValue = editorRef.current.innerHTML
      onChange(newValue)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle common shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b':
          e.preventDefault()
          handleCommand('bold')
          break
        case 'i':
          e.preventDefault()
          handleCommand('italic')
          break
        case 'u':
          e.preventDefault()
          handleCommand('underline')
          break
      }
    }
  }

  return (
    <div className="border border-border dark:border-border rounded-md bg-card dark:bg-card">
      {/* Toolbar */}
      <div className="border-b border-border dark:border-border p-2 flex gap-1 bg-muted/50 dark:bg-muted/50 rounded-t-md react-grid-no-drag">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 hover:bg-background dark:hover:bg-background react-grid-no-drag"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            e.nativeEvent.stopImmediatePropagation()
            handleCommand('bold')
          }}
          onMouseDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
          title="Bold (Ctrl+B)"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 hover:bg-background dark:hover:bg-background react-grid-no-drag"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            e.nativeEvent.stopImmediatePropagation()
            handleCommand('italic')
          }}
          onMouseDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
          title="Italic (Ctrl+I)"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 hover:bg-background dark:hover:bg-background react-grid-no-drag"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            e.nativeEvent.stopImmediatePropagation()
            handleCommand('underline')
          }}
          onMouseDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
          title="Underline (Ctrl+U)"
        >
          <Underline className="h-4 w-4" />
        </Button>
      </div>
      
      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        className={`p-3 min-h-[100px] outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:ring-offset-2 bg-background dark:bg-background text-foreground dark:text-foreground rounded-b-md ${className}`}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        style={{ whiteSpace: 'normal' }}
        suppressContentEditableWarning={true}
      />
    </div>
  )
}

export default RichTextEditor 
