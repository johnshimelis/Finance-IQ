import React from 'react'
import { View } from '@react-pdf/renderer'
import { pdfStyles } from '../styles/pdfStyles'
import { renderContent } from '../utils/renderContent'

export const PDFSectionRenderer = ({
  title,
  description,
  content
}: {
  title: string
  description: string
  content: string
}) => (
  <View style={pdfStyles.section}>
    <View style={pdfStyles.sectionTitle}>
      {renderContent(title, pdfStyles.sectionTitle)}
    </View>
    <View style={pdfStyles.sectionDescription}>
      {renderContent(description, pdfStyles.sectionDescription)}
    </View>
    <View style={pdfStyles.sectionContent}>
      {renderContent(content, pdfStyles.sectionContent)}
    </View>
  </View>
) 