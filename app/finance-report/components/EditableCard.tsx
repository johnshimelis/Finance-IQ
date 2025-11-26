import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import EditableContent from './EditableContent'

interface EditableCardProps {
  title: string
  description: string
  onTitleChange: (value: string) => void
  onDescriptionChange: (value: string) => void
  children: React.ReactNode
  className?: string
  isInColumn?: boolean
  loggedIn?: boolean
  canEdit?: boolean
}

const EditableCard: React.FC<EditableCardProps> = ({
  canEdit,
  title,
  description,
  onTitleChange,
  onDescriptionChange,
  children,
  className = "",
  isInColumn = false,
  loggedIn = true
}) => {
  return (
    <div className={`relative ${className?.includes('h-auto') ? '' : 'h-full flex flex-col'} ${className}`}>
      <CardHeader className={`pb-4 p-0 ${className?.includes('h-auto') ? '' : 'flex-shrink-0'}`}>
        {title && (
          <CardTitle className="card-title text-3xl font-bold rounded transition-all duration-200">
            <EditableContent
              initialValue={title}
              onSave={onTitleChange}
              className={isInColumn ? "text-3xl font-bold" : "text-2xl font-bold"}
              isTitle={true}
              richText={true}
              loggedIn={loggedIn}
            />
          </CardTitle>
        )}
        {/* <hr  className='border-t-2 border-gray-500'/> */}
        <div className="mt-2">
          <EditableContent
            initialValue={description}
            onSave={onDescriptionChange}
            className={isInColumn ? "text-sm text-muted-foreground" : "text-base text-muted-foreground"}
            isTitle={true}
            richText={true}
            loggedIn={loggedIn}
          />
        </div>
      </CardHeader>
      <CardContent className={`pt-0 ${className?.includes('h-auto') ? '' : 'flex-1 min-h-0'}`}>
        {children}
      </CardContent>
    </div>
  )
}

export default EditableCard 