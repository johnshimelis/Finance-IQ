import { StyleSheet, Font } from '@react-pdf/renderer'

// Register fonts
Font.register({
  family: 'Open Sans',
  fonts: [
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-regular.ttf' },
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-600.ttf', fontWeight: 600 },
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-700.ttf', fontWeight: 700 },
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-italic.ttf', fontStyle: 'italic' }
  ]
});

// Define reusable PDF styles
export const pdfStyles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 20,
    paddingBottom: 30, // Reduced padding for footer
    fontFamily: 'Open Sans',
    fontSize: 12,
    lineHeight: 1.5,
    color: '#333'
  },
  
  // Header styles
  header: {
    marginBottom: 20,
    textAlign: 'center',
    borderBottom: '2 solid #2563eb',
    paddingBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: 700,
    color: '#1e40af',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 15,
  },
  date: {
    fontSize: 10,
    color: '#9ca3af',
  },
  
  // Section styles
  section: {
    marginBottom: 15,
    breakInside: 'avoid',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: '#1e40af',
    marginBottom: 6,
    borderBottom: '1 solid #e5e7eb',
    paddingBottom: 4,
  },
  sectionDescription: {
    fontSize: 10,
    color: '#6b7280',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  sectionContent: {
    fontSize: 12,
    lineHeight: 1.6,
    color: '#374151',
  },
  
  // Text formatting styles
  bold: {
    fontWeight: 'bold',
  },
  italic: {
    fontStyle: 'italic',
  },
  underline: {
    textDecoration: 'underline',
  },
  
  // Two column layout
  twoColumnContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 25,
  },
  column: {
    flex: 1,
  },
  
  // Metrics grid
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
    marginTop: 10,
  },
  metricCard: {
    width: '22%',
    backgroundColor: '#f8fafc',
    padding: 15,
    border: '1 solid #e2e8f0',
    borderRadius: 4,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 700,
    color: '#0f766e',
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 9,
    color: '#64748b',
  },
  
  // Table styles
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: 10,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '1 solid #e5e7eb',
  },
  tableCell: {
    padding: 8,
    textAlign: 'left',
    fontSize: 9,
  },
  tableHeader: {
    backgroundColor: '#f8fafc',
    fontWeight: 'bold',
  },
  tableHeaderText: {
    fontSize: 10,
    color: '#1e40af',
  },
  tableCellText: {
    fontSize: 10,
    color: '#374151',
  },
  
  // Footer styles
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    borderTop: '1 solid #e5e7eb',
    paddingTop: 15,
  },
  footerText: {
    fontSize: 9,
    color: '#9ca3af',
    marginBottom: 2,
  },
  
  // Page number
  pageNumber: {
    position: 'absolute',
    fontSize: 9,
    bottom: 15,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#9ca3af',
  },
  
  // Paragraph and list styles for rich text
  paragraph: {
    marginBottom: 8
  },
  bulletList: {
    marginLeft: 10,
    marginBottom: 8
  },
  bulletItem: {
    flexDirection: 'row',
    marginBottom: 4
  },
  bullet: {
    marginRight: 5
  },
  strong: {
    fontWeight: 'bold'
  },
  emphasis: {
    fontStyle: 'italic'
  }
}); 