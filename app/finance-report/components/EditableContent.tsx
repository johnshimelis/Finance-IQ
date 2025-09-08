import React, { useState, useEffect } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Edit3, Save } from 'lucide-react'
import RichTextEditor from './RichTextEditor'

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

  const handleContentClick = () => {
    if (loggedIn) {
      setIsEditing(true)
    }
  }

  if (isEditing) {
    return (
      <div className="space-y-3 w-full">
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
        <div className="flex gap-2 justify-start">
          <Button size="sm" onClick={handleSave}>
            <Save className="w-3 h-3 mr-1" />
            Save
          </Button>
          <Button size="sm" variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
        </div>
      </div>
    )
  }

  // For titles, use inline-flex to make the container fit the content width
  if (isTitle) {
    return (
      <div className="group/editable inline-flex items-center gap-1">
        <div
          className={`${className} ${multiline ? 'whitespace-pre-wrap' : ''} ${loggedIn ? 'cursor-pointer hover:bg-muted hover:bg-opacity-50 transition-colors duration-200' : ''} ${multiline ? 'p-2 rounded min-h-[40px]' : 'p-1 rounded'} ${isTitle ? 'min-h-[2rem]' : ''} ${loggedIn ? 'pr-6' : ''}`}
          onClick={handleContentClick}
          title={loggedIn ? "Click to edit" : ""}
          dangerouslySetInnerHTML={richText ? { __html: value } : undefined}
        >
          {richText ? null : value}
        </div>
        {showEditButton && loggedIn && (
          <Button
            size="sm"
            variant="ghost"
            className="h-5 w-5 p-0 bg-background/80 dark:bg-background/80 hover:bg-background dark:hover:bg-background border border-border shadow-sm opacity-0 group-hover/editable:opacity-100"
            onClick={() => setIsEditing(true)}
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
    <div className="group/editable relative w-full">
      <div 
        className={`${className} ${multiline ? 'whitespace-pre-wrap' : ''} ${loggedIn ? 'cursor-pointer hover:bg-muted hover:bg-opacity-50 transition-colors duration-200' : ''} ${multiline ? 'p-2 rounded min-h-[40px]' : 'p-1 rounded'} ${isTitle ? 'min-h-[2rem]' : ''} ${loggedIn ? 'pr-6' : ''}`}
        onClick={handleContentClick}
        title={loggedIn ? "Click to edit" : ""}
        dangerouslySetInnerHTML={richText ? { __html: value } : undefined}
      >
        {richText ? null : value}
      </div>
      {showEditButton && loggedIn && (
        <Button
          size="sm"
          variant="ghost"
          className="absolute top-1/2 -translate-y-1/2 right-1 h-5 w-5 p-0 bg-background/80 dark:bg-background/80 hover:bg-background dark:hover:bg-background border border-border shadow-sm opacity-0 group-hover/editable:opacity-100"
          onClick={() => setIsEditing(true)}
          title="Edit this content"
        >
          <Edit3 className="w-3 h-3" />
        </Button>
      )}
    </div>
  )
}

export default EditableContent 