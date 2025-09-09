import React from 'react'
import EditableCard from '../EditableCard'
import EditableContent from '../EditableContent'

export default function FooterSection() {
  return (
    <div className="report-footer-web-only">
      <EditableCard
        title=""
        description=""
        onTitleChange={() => {}} // Non-editable title
        onDescriptionChange={() => {}} // Non-editable description
      >
        <div className="text-center space-y-2">
          <EditableContent
            initialValue="This report was generated using FinanceIQ - Professional Financial Analytics Platform"
            onSave={() => {}} // Read-only for now
            className="text-base text-muted-foreground"
            richText={true}
          />
          <EditableContent
            initialValue="© 2024 FinanceIQ. All rights reserved."
            onSave={() => {}} // Read-only for now
            className="text-base text-muted-foreground"
            richText={true}
          />
        </div>
      </EditableCard>
    </div>
  )
} 