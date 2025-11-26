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
  headerDate?: string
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
  loggedIn = true,
  headerDate
}) => {
  return (
    <Card className={`relative ${className}`}>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="card-title text-3xl font-bold rounded px-2 transition-all duration-200">
              <EditableContent
                initialValue={title}
                onSave={onTitleChange}
                className={isInColumn ? "text-3xl font-bold" : "text-2xl font-bold"}
                isTitle={true}
                richText={true}
                loggedIn={loggedIn}
              />
            </CardTitle>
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
          </div>
          {headerDate && (
            <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 ml-4 mt-1 whitespace-nowrap">
              {headerDate}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0 p-0">
        {children}
      </CardContent>
    </Card>
  )
}

export default EditableCard 