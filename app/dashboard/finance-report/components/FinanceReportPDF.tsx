import React from 'react'
import { Document, Page, Text, View } from '@react-pdf/renderer'
import { defaultReportData } from '../constants/reportTemplate'
import { pdfStyles } from '../styles/pdfStyles'
import { renderContent } from '../utils/renderContent'
import { PDFSectionRenderer } from './PDFSectionRenderer'

interface FinanceReportPDFProps {
  data: typeof defaultReportData
}

const FinanceReportPDF: React.FC<FinanceReportPDFProps> = ({ data }) => {
  // Format date
  const currentDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })

  return (
    <Document>
      <Page size="A4" style={pdfStyles.page}>
        {/* Header */}
        <View style={pdfStyles.header}>
          <View style={pdfStyles.title}>
            {renderContent(data.title, pdfStyles.title)}
          </View>
          <View style={pdfStyles.subtitle}>
            {renderContent(data.subtitle, pdfStyles.subtitle)}
          </View>
          <Text style={pdfStyles.date}>Generated on {currentDate}</Text>
        </View>

        {/* Executive Summary */}
        <PDFSectionRenderer
          title={data.executiveSummaryTitle}
          description={data.executiveSummaryDescription}
          content={data.executiveSummary}
        />



        {/* Two Column Layout for Revenue and Expense Analysis */}
        <View style={pdfStyles.twoColumnContainer}>
          <View style={pdfStyles.column}>
            <View style={pdfStyles.sectionTitle}>
              {renderContent(data.revenueAnalysisTitle, pdfStyles.sectionTitle)}
            </View>
            <View style={pdfStyles.sectionDescription}>
              {renderContent(data.revenueAnalysisDescription, pdfStyles.sectionDescription)}
            </View>
            <View style={pdfStyles.sectionContent}>
              {renderContent(data.revenueAnalysis, pdfStyles.sectionContent)}
            </View>
          </View>
          
          <View style={pdfStyles.column}>
            <View style={pdfStyles.sectionTitle}>
              {renderContent(data.expenseManagementTitle, pdfStyles.sectionTitle)}
            </View>
            <View style={pdfStyles.sectionDescription}>
              {renderContent(data.expenseManagementDescription, pdfStyles.sectionDescription)}
            </View>
            <View style={pdfStyles.sectionContent}>
              {renderContent(data.expenseBreakdown, pdfStyles.sectionContent)}
            </View>
          </View>
        </View>

        {/* Financial Metrics Summary */}
        <View style={pdfStyles.section}>
          <View style={pdfStyles.sectionTitle}>
            <Text style={pdfStyles.sectionTitle}>Financial Metrics</Text>
          </View>
          <View style={pdfStyles.sectionDescription}>
            <Text style={pdfStyles.sectionDescription}>Key performance indicators and financial metrics</Text>
          </View>
          
          <View style={pdfStyles.metricsGrid}>
            <View style={pdfStyles.metricCard}>
              <View style={pdfStyles.metricValue}>
                {renderContent(data.blocks?.find(b => b.type === 'metrics')?.metrics?.q4Revenue || '$1.4M', pdfStyles.metricValue)}
              </View>
              <View style={pdfStyles.metricLabel}>
                <Text style={pdfStyles.metricLabel}>Q4 Revenue</Text>
              </View>
            </View>
            
            <View style={pdfStyles.metricCard}>
              <View style={pdfStyles.metricValue}>
                {renderContent(data.blocks?.find(b => b.type === 'metrics')?.metrics?.profitMargin || '31.5%', pdfStyles.metricValue)}
              </View>
              <View style={pdfStyles.metricLabel}>
                <Text style={pdfStyles.metricLabel}>Profit Margin</Text>
              </View>
            </View>
            
            <View style={pdfStyles.metricCard}>
              <View style={pdfStyles.metricValue}>
                {renderContent(data.blocks?.find(b => b.type === 'metrics')?.metrics?.yoyGrowth || '15%', pdfStyles.metricValue)}
              </View>
              <View style={pdfStyles.metricLabel}>
                <Text style={pdfStyles.metricLabel}>YoY Growth</Text>
              </View>
            </View>
            
            <View style={pdfStyles.metricCard}>
              <View style={pdfStyles.metricValue}>
                {renderContent(data.blocks?.find(b => b.type === 'metrics')?.metrics?.roi || '24%', pdfStyles.metricValue)}
              </View>
              <View style={pdfStyles.metricLabel}>
                <Text style={pdfStyles.metricLabel}>ROI</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quarterly Financial Table */}
        <View style={pdfStyles.section}>
          <View style={pdfStyles.sectionTitle}>
            {renderContent(data.quarterlyTableTitle, pdfStyles.sectionTitle)}
          </View>
          <View style={pdfStyles.sectionDescription}>
            {renderContent(data.quarterlyTableDescription, pdfStyles.sectionDescription)}
          </View>
          
          <View style={[pdfStyles.table, { marginTop: 15 }]}>
            {/* Table Header */}
            <View style={pdfStyles.tableRow}>
              <View style={[pdfStyles.tableCell, pdfStyles.tableHeader, { width: '25%' }]}>
                {renderContent(data.quarterlyTableHeaders.period, pdfStyles.tableHeaderText)}
              </View>
              <View style={[pdfStyles.tableCell, pdfStyles.tableHeader, { width: '25%' }]}>
                {renderContent(data.quarterlyTableHeaders.revenue, pdfStyles.tableHeaderText)}
              </View>
              <View style={[pdfStyles.tableCell, pdfStyles.tableHeader, { width: '25%' }]}>
                {renderContent(data.quarterlyTableHeaders.netIncome, pdfStyles.tableHeaderText)}
              </View>
              <View style={[pdfStyles.tableCell, pdfStyles.tableHeader, { width: '25%' }]}>
                {renderContent(data.quarterlyTableHeaders.grossProfitMargin, pdfStyles.tableHeaderText)}
              </View>
            </View>
            
            {/* Table Rows */}
            {data.quarterlyTableData.map((row, index) => (
              <View key={index} style={pdfStyles.tableRow}>
                <View style={[pdfStyles.tableCell, { width: '25%' }]}>
                  {renderContent(row.period, pdfStyles.tableCellText)}
                </View>
                <View style={[pdfStyles.tableCell, { width: '25%' }]}>
                  {renderContent(row.revenue, [pdfStyles.tableCellText, { color: '#0f766e' }])}
                </View>
                <View style={[pdfStyles.tableCell, { width: '25%' }]}>
                  {renderContent(row.netIncome, [pdfStyles.tableCellText, { color: '#1e40af' }])}
                </View>
                <View style={[pdfStyles.tableCell, { width: '25%' }]}>
                  {renderContent(row.grossProfitMargin, [pdfStyles.tableCellText, { color: '#9333ea' }])}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Revenue Growth Chart Note */}
        <View style={pdfStyles.section}>
          <View style={pdfStyles.sectionTitle}>
            <Text style={pdfStyles.sectionTitle}>Revenue Growth Trend</Text>
          </View>
          <View style={pdfStyles.sectionDescription}>
            <Text style={pdfStyles.sectionDescription}>Quarterly revenue performance visualization</Text>
          </View>
          
          <View style={pdfStyles.sectionContent}>
            <Text style={pdfStyles.sectionContent}>
              This section contains an interactive revenue growth chart showing quarterly performance data from Q1 to Q4 2024. 
              The chart visualizes the revenue trend with values ranging from $1.2M in Q1 to $2.1M in Q4, 
              demonstrating a consistent upward trajectory throughout the year.
            </Text>
          </View>
        </View>

        {/* Future Outlook */}
        <PDFSectionRenderer
          title={data.futureOutlookTitle}
          description={data.futureOutlookDescription}
          content={data.futureOutlook}
        />

        {/* Footer */}
        <View style={pdfStyles.footer}>
          <Text style={pdfStyles.footerText}>
            This report was generated using FinanceIQ - Professional Financial Analytics Platform
          </Text>
          <Text style={pdfStyles.footerText}>© 2024 FinanceIQ. All rights reserved.</Text>
        </View>

        {/* Page Number */}
        <Text style={pdfStyles.pageNumber} render={({ pageNumber, totalPages }) => (
          `Page ${pageNumber} of ${totalPages}`
        )} fixed />
      </Page>
    </Document>
  )
}

export default FinanceReportPDF 
