import React from 'react'
import EditableContent from '../EditableContent'

interface FinancialSectionTextProps {
  title?: string
  content: string
  onSave: (content: string) => void
  onTitleChange?: (title: string) => void
}

export default function FinancialSectionText({
  title,
  content,
  onSave,
  onTitleChange
}: FinancialSectionTextProps) {
  return (
    <div className="py-3 space-y-2 report-section">
      {title && (
        <div className="mb-2">
          {onTitleChange ? (
            <EditableContent
              initialValue={title}
              onSave={onTitleChange}
              className="text-lg font-semibold text-gray-700"
              isTitle={true}
            />
          ) : (
            <h3 className="text-lg font-semibold text-gray-700">{title}</h3>
          )}
        </div>
      )}
      
      <div className="prose prose-sm max-w-none">
        <EditableContent
          initialValue={content}
          onSave={onSave}
          multiline={true}
          richText={true}
          className="text-gray-600 text-base w-full"
        />
      </div>
    </div>
  )
} 