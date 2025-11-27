import React, { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save } from "lucide-react"

interface SaveViewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (name: string) => void
}

export default function SaveViewDialog({ open, onOpenChange, onSave }: SaveViewDialogProps) {
  const [viewName, setViewName] = useState("")
  const [error, setError] = useState("")

  const handleSave = () => {
    if (!viewName.trim()) {
      setError("Please enter a name for your view")
      return
    }

    onSave(viewName)
    setViewName("")
    setError("")
    onOpenChange(false)
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setViewName("")
      setError("")
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Save className="h-5 w-5 text-blue-500" />
            Save Current View
          </DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">View Name</Label>
              <Input
                id="name"
                placeholder="My Custom View"
                value={viewName}
                onChange={(e) => {
                  setViewName(e.target.value)
                  if (error) setError("")
                }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSave()
                }}
              />
              {error && <p className="text-sm text-red-500">{error}</p>}
            </div>
            <p className="text-sm text-muted-foreground">
              Save the current configuration of metrics and date range for quick access later.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save View</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
} 