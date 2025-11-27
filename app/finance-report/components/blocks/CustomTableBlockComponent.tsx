import React, { useState } from 'react'
import { CustomTableBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Trash2, GripVertical, Plus, Minus, Table } from 'lucide-react'

interface CustomTableBlockComponentProps {
  block: CustomTableBlock
  onUpdate: (block: CustomTableBlock) => void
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

export default function CustomTableBlockComponent({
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
}: CustomTableBlockComponentProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(block.title)
  const [columnHeaders, setColumnHeaders] = useState(block.columnHeaders)
  const [rows, setRows] = useState(block.rows)

  const handleSave = () => {
    onUpdate({
      ...block,
      title,
      columnHeaders,
      rows
    })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setTitle(block.title)
    setColumnHeaders(block.columnHeaders)
    setRows(block.rows)
    setIsEditing(false)
  }

  const addColumn = () => {
    const newColumnHeaders = [...columnHeaders, `Column ${columnHeaders.length + 1}`]
    const newRows = rows.map(row => [...row, ''])
    setColumnHeaders(newColumnHeaders)
    setRows(newRows)
  }

  const removeColumn = (columnIndex: number) => {
    if (columnHeaders.length > 1) {
      const newColumnHeaders = columnHeaders.filter((_, index) => index !== columnIndex)
      const newRows = rows.map(row => row.filter((_, index) => index !== columnIndex))
      setColumnHeaders(newColumnHeaders)
      setRows(newRows)
    }
  }

  const addRow = () => {
    const newRow = new Array(columnHeaders.length).fill('')
    setRows([...rows, newRow])
  }

  const removeRow = (rowIndex: number) => {
    if (rows.length > 1) {
      setRows(rows.filter((_, index) => index !== rowIndex))
    }
  }

  const updateColumnHeader = (columnIndex: number, value: string) => {
    const newHeaders = [...columnHeaders]
    newHeaders[columnIndex] = value
    setColumnHeaders(newHeaders)
  }

  const updateCell = (rowIndex: number, columnIndex: number, value: string) => {
    const newRows = [...rows]
    newRows[rowIndex][columnIndex] = value
    setRows(newRows)
  }

  const getFontSize = () => {
    return isInColumn ? 'text-sm' : 'text-base'
  }

  const getTitleSize = () => {
    return isInColumn ? 'text-lg' : 'text-xl'
  }

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-primary bg-primary/10' 
          : isDropTarget
          ? 'border-green-400 bg-green-50 dark:bg-green-900/20 border-dashed'
          : 'border-transparent'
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
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">Table Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter table title..."
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-foreground">Table Data</label>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={addColumn}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      variant="outline"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Column
                    </Button>
                    <Button
                      size="sm"
                      onClick={addRow}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      variant="outline"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Row
                    </Button>
                  </div>
                </div>

                <div className="border border-border rounded-lg overflow-hidden">
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full border-collapse bg-background">
                      <thead>
                        <tr className="bg-muted">
                          {columnHeaders.map((header, columnIndex) => (
                            <th key={columnIndex} className="border border-border p-2 relative group/header">
                              <Input
                                value={header}
                                onChange={(e) => updateColumnHeader(columnIndex, e.target.value)}
                                className="font-semibold border-0 bg-transparent p-1"
                                placeholder={`Column ${columnIndex + 1}`}
                              />
                              {columnHeaders.length > 1 && (
                                <button
                                  onClick={() => removeColumn(columnIndex)}
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                  }}
                                  className="absolute top-1 right-1 opacity-0 group-hover/header:opacity-100 transition-opacity bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs"
                                  title="Remove column"
                                >
                                  ×
                                </button>
                              )}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, rowIndex) => (
                          <tr key={rowIndex} className="group/row">
                            {row.map((cell, columnIndex) => (
                              <td key={columnIndex} className="border border-border p-2 relative">
                                <Input
                                  value={cell}
                                  onChange={(e) => updateCell(rowIndex, columnIndex, e.target.value)}
                                  className="border-0 bg-transparent p-1"
                                  placeholder="Enter data..."
                                />
                              </td>
                            ))}
                            {rows.length > 1 && (
                              <td className="border border-border p-2 w-8">
                                <button
                                  onClick={() => removeRow(rowIndex)}
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                  }}
                                  className="opacity-0 group-hover/row:opacity-100 transition-opacity bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs"
                                  title="Remove row"
                                >
                                  ×
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleSave}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                >
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCancel}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                >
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
              <h3 className={`font-semibold mb-4 text-foreground ${getTitleSize()}`}>
                {block.title || 'Untitled Table'}
              </h3>
              <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-muted">
                        {block.columnHeaders.map((header, index) => (
                          <th key={index} className={`border border-border p-3 text-left font-semibold text-foreground ${getFontSize()}`}>
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row, rowIndex) => (
                        <tr key={rowIndex} className="hover:bg-muted">
                          {row.map((cell, columnIndex) => (
                            <td key={columnIndex} className={`border border-border p-3 text-foreground ${getFontSize()}`}>
                              {cell || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              {block.rows.length === 0 && (
                <div className="text-center text-muted-foreground py-8 border border-dashed border-border rounded">
                  Click to add table data
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(block.id)
            }}
            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
} 