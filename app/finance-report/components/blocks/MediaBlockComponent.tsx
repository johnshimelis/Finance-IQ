import React, { useState } from 'react'
import { MediaBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Trash2, GripVertical, Upload, Image, X } from 'lucide-react'
import { Permissions } from '../../types/permissions'

interface MediaBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: MediaBlock
  onUpdate: (block: MediaBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDragEnter?: (e: React.DragEvent) => void
  onDragLeave?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  isDropTarget?: boolean
  isInColumn?: boolean
}

export default function MediaBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget = false,
  isInColumn = false
}: MediaBlockComponentProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [caption, setCaption] = useState(block.caption)
  const [url, setUrl] = useState(block.url || '')
  const [urls, setUrls] = useState(block.urls || [])
  const [alt, setAlt] = useState(block.alt || '')
  const canEdit = permissions?.canEdit;

  const handleSave = () => {
    onUpdate({
      ...block,
      mediaType: 'image',
      title: 'Image',
      caption,
      url,
      urls: undefined, // Remove urls array
      alt
    })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setCaption(block.caption)
    setUrl(block.url || '')
    setUrls([]) // Clear urls array
    setAlt(block.alt || '')
    setIsEditing(false)
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      // Only allow one image - take the first file only
      const file = files[0]
      const fileUrl = URL.createObjectURL(file)
      
      // Always use single image approach
      setUrl(fileUrl)
      setUrls([]) // Clear any existing urls array
    }
  }

  // Check if we already have an image
  const hasImage: boolean = Boolean(url) || urls.length > 0

  const renderMedia = () => {
    if (!url) {
      return (
        <div className="border-2 border-dashed border-border rounded-lg p-8 text-center text-muted-foreground">
          <Image className="w-12 h-12 mx-auto mb-2" />
          <p>No image selected</p>
        </div>
      )
    }

    // Single image display
    return (
      <img 
        src={url} 
        alt={alt || 'Uploaded image'}
        className={`w-full rounded-lg object-cover ${isInColumn ? 'h-48' : 'h-64'}`}
        onError={(e) => {
          const target = e.target as HTMLImageElement
          target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjI0IiBoZWlnaHQ9IjI0IiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMiAxNkM4LjY4NjI5IDE2IDYgMTMuMzEzNyA2IDEwQzYgNi42ODYyOSA4LjY4NjI5IDQgMTIgNEMxNS4zMTM3IDQgMTggNi42ODYyOSAxOCAxMEMxOCAxMy4zMTM3IDE1LjMxMzcgMTYgMTIgMTZaIiBmaWxsPSIjOUNBM0FGIi8+Cjwvc3ZnPgo='
        }}
      />
    )
  }

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : isDropTarget
          ? 'border-green-400 bg-green-50 dark:bg-green-900/20 border-dashed'
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        {loggedIn && canEdit &&
        <div 
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        }
        
        <div className="flex-1">
          {loggedIn && canEdit && isEditing ? (
            <div className="space-y-4">
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium mb-2">Upload Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id={`file-upload-${block.id}`}
                />
                <Button 
                  variant="outline" 
                  onClick={() => document.getElementById(`file-upload-${block.id}`)?.click()}
                  className="w-full"
                  disabled={hasImage}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {hasImage ? 'Image Uploaded' : 'Upload Image'}
                </Button>
                <p className="text-xs text-muted-foreground mt-1">
                  {hasImage ? 'Only one image allowed per block' : 'Select an image to upload'}
                </p>
              </div>

              {/* Current Images Preview */}
              {url && (
                <div>
                  <label className="block text-sm font-medium mb-2">Current Image</label>
                  <div className="flex gap-2 items-center">
                    <img 
                      src={url} 
                      alt="Preview"
                      className="w-12 h-12 object-cover rounded border"
                    />
                    <span className="flex-1 text-sm text-muted-foreground">
                      Uploaded image
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setUrl('')}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Alt Text */}
              <div>
                <label className="block text-sm font-medium mb-2">Alt Text</label>
                <Input
                  value={alt}
                  onChange={(e) => setAlt(e.target.value)}
                  placeholder="Describe the image for accessibility..."
                />
              </div>

              {/* Caption */}
              <div>
                <label className="block text-sm font-medium mb-2">Caption</label>
                <Textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption..."
                  rows={3}
                />
              </div>
              
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSave}>
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div 
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                setIsEditing(true)
              }}
            >
              {renderMedia()}
              
              {block.caption && (
                <p className={`mt-3 text-muted-foreground ${isInColumn ? 'text-sm' : 'text-base'}`}>
                  {block.caption}
                </p>
              )}
            </div>
          )}
        </div>
        
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          {loggedIn &&  canEdit &&
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(block.id)
            }}
            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
          }
        </div>
      </div>
    </div>
  )
} 