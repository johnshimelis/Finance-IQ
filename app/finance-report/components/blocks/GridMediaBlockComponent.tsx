import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Trash2, GripVertical, Upload, Image, X, Plus } from 'lucide-react'
import GridBlockComponent from './GridBlockComponent'
import { GridMediaBlock, MediaItem } from '../../types/blocks'
import { Permissions } from '../../types/permissions'

interface GridMediaBlockComponentProps {
  permissions: Permissions | null;
  block: GridMediaBlock
  onUpdate: (block: GridMediaBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  isInColumn?: boolean
  loggedIn?: boolean
}

export default function GridMediaBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  isInColumn = false
}: GridMediaBlockComponentProps) {
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [newItemUrl, setNewItemUrl] = useState('')
  const [newItemAlt, setNewItemAlt] = useState('')
  const [newItemCaption, setNewItemCaption] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const canEdit = permissions?.canEdit;

  // Generate a unique ID
  const generateId = () => `media-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`

  // Handle adding a new media item
  const handleAddItem = () => {
    if (newItemUrl) {
      const newItem: MediaItem = {
        id: generateId(),
        url: newItemUrl,
        alt: newItemAlt,
        caption: newItemCaption
      }

      onUpdate({
        ...block,
        mediaItems: [...block.mediaItems, newItem]
      })

      // Reset form
      setNewItemUrl('')
      setNewItemAlt('')
      setNewItemCaption('')
      setShowAddForm(false)
    }
  }

  // Handle updating an existing media item
  const handleUpdateItem = (updatedItem: MediaItem) => {
    const updatedItems = block.mediaItems.map(item => 
      item.id === updatedItem.id ? updatedItem : item
    )
    
    onUpdate({
      ...block,
      mediaItems: updatedItems
    })
    
    setEditingItemId(null)
  }

  // Handle deleting a media item
  const handleDeleteItem = (itemId: string) => {
    const updatedItems = block.mediaItems.filter(item => item.id !== itemId)
    
    onUpdate({
      ...block,
      mediaItems: updatedItems
    })
  }

  // Handle reordering media items
  const handleReorderItems = (newItems: MediaItem[]) => {
    onUpdate({
      ...block,
      mediaItems: newItems
    })
  }

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      const file = files[0]
      const fileUrl = URL.createObjectURL(file)
      setNewItemUrl(fileUrl)
    }
  }

  // Render a media item
  const renderMediaItem = (item: MediaItem, index: number) => {
    const isEditing = item.id === editingItemId
    
    if (isEditing) {
      return (
        <div className="bg-white rounded-lg shadow-sm p-4 border-2 border-blue-300 h-full">
          <div className="space-y-3">
            {/* Preview */}
            <img 
              src={item.url} 
              alt={item.alt || 'Preview'}
              className="w-full h-32 object-cover rounded-lg"
            />
            
            {/* Alt Text */}
            <div>
              <label className="block text-xs font-medium mb-1">Alt Text</label>
              <Input
                value={item.alt}
                onChange={(e) => handleUpdateItem({...item, alt: e.target.value})}
                placeholder="Describe the image..."
              />
            </div>
            
            {/* Caption */}
            <div>
              <label className="block text-xs font-medium mb-1">Caption</label>
              <Textarea
                value={item.caption}
                onChange={(e) => handleUpdateItem({...item, caption: e.target.value})}
                placeholder="Add a caption..."
                rows={2}
              />
            </div>
            
            {/* Actions */}
            <div className="flex justify-between">
              <Button size="sm" onClick={() => setEditingItemId(null)}>
                Done
              </Button>
              <Button 
                size="sm" 
                variant="destructive" 
                onClick={() => handleDeleteItem(item.id)}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )
    }
    
    return (
      <div 
        className="bg-white rounded-lg shadow-sm h-full overflow-hidden transition-all hover:shadow-md cursor-pointer"
        onClick={() => setEditingItemId(item.id)}
      >
        <div className="relative">
          <img 
            src={item.url} 
            alt={item.alt || 'Media item'}
            className="w-full h-48 object-cover"
          />
          {loggedIn && canEdit &&
          <button 
            className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-sm opacity-0 hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation()
              handleDeleteItem(item.id)
            }}
          >
            <Trash2 className="w-4 h-4 text-red-500" />
          </button>
          }
        </div>
        {item.caption && (
          <div className="p-3">
            <p className="text-sm text-gray-700">{item.caption}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <GridBlockComponent
      blockId={block.id}
      items={block.mediaItems}
      onUpdateItems={(newItems) => handleReorderItems(newItems as MediaItem[])}
      renderItem={renderMediaItem}
      maxItemsPerRow={3}
      className=""
      title={block.title}
      description={block.description}
      isSelected={isSelected}
      onSelect={onSelect}
      onDelete={onDelete}
      isDragging={isDragging}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {/* Add new media item button */}
      <div className="mt-4">
        {!showAddForm ? (
          <Button 
            variant="outline" 
            onClick={() => setShowAddForm(true)}
            className="w-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Media Item
          </Button>
        ) : (
          <div className="bg-gray-50 p-4 rounded-lg border">
            <h4 className="text-sm font-medium mb-3">Add New Media Item</h4>
            
            {/* Image Upload */}
            <div className="mb-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                id={`grid-file-upload-${block.id}`}
              />
              <Button 
                variant="outline" 
                onClick={() => document.getElementById(`grid-file-upload-${block.id}`)?.click()}
                className="w-full"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Image
              </Button>
            </div>
            
            {/* Preview */}
            {newItemUrl && (
              <div className="mb-3">
                <img 
                  src={newItemUrl} 
                  alt="Preview"
                  className="w-full h-32 object-cover rounded-lg"
                />
              </div>
            )}
            
            {/* Alt Text */}
            <div className="mb-3">
              <label className="block text-xs font-medium mb-1">Alt Text</label>
              <Input
                value={newItemAlt}
                onChange={(e) => setNewItemAlt(e.target.value)}
                placeholder="Describe the image..."
              />
            </div>
            
            {/* Caption */}
            <div className="mb-3">
              <label className="block text-xs font-medium mb-1">Caption</label>
              <Textarea
                value={newItemCaption}
                onChange={(e) => setNewItemCaption(e.target.value)}
                placeholder="Add a caption..."
                rows={2}
              />
            </div>
            
            {/* Actions */}
            <div className="flex gap-2">
              <Button 
                size="sm" 
                onClick={handleAddItem}
                disabled={!newItemUrl}
              >
                Add Item
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => {
                  setShowAddForm(false)
                  setNewItemUrl('')
                  setNewItemAlt('')
                  setNewItemCaption('')
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </GridBlockComponent>
  )
} 