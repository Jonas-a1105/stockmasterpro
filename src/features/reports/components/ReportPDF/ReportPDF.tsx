import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

interface KPI {
  label: string;
  value: string | number;
}

interface Column {
  label: string;
  key: string;
  width?: string;
}

interface ReportPDFProps {
  title?: string;
  data?: Record<string, unknown>[];
  columns?: Column[];
  kpis?: KPI[];
  currentDate?: string;
  footerText?: string;
  pageLabel?: string;
  ofLabel?: string;
  detailLabel?: string;
}

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#FFFFFF',
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 20,
    marginBottom: 30,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIcon: {
    width: 24,
    height: 24,
    backgroundColor: '#0F172A',
    borderRadius: 6,
    marginRight: 10,
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  reportMeta: {
    textAlign: 'right',
  },
  reportTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748B',
    marginBottom: 4,
  },
  reportDate: {
    fontSize: 10,
    color: '#94A3B8',
  },
  kpiContainer: {
    flexDirection: 'row',
    marginBottom: 30,
    gap: 15,
  },
  kpiCard: {
    flex: 1,
    padding: 15,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  kpiLabel: {
    fontSize: 9,
    color: '#64748B',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 15,
    paddingLeft: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
  },
  table: {
    display: 'table',
    width: 'auto',
    borderStyle: 'solid',
    borderColor: '#F1F5F9',
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tableHeader: {
    backgroundColor: '#F8FAFC',
  },
  tableCol: {
    width: '20%',
    padding: 8,
  },
  tableCellHeader: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#475569',
  },
  tableCell: {
    fontSize: 9,
    color: '#64748B',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 8,
    color: '#94A3B8',
  }
});

const ReportPDF: React.FC<ReportPDFProps> = ({ 
  title = '', 
  data = [], 
  columns = [], 
  kpis = [], 
  currentDate = '', 
  footerText = 'StockMaster Pro - Business Intelligence Report',
  pageLabel = 'Page',
  ofLabel = 'of',
  detailLabel = 'Records Detail'
}) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon} />
            <Text style={styles.companyName}>StockMaster Pro</Text>
          </View>
          <View style={styles.reportMeta}>
            <Text style={styles.reportTitle}>{title}</Text>
            <Text style={styles.reportDate}>{currentDate}</Text>
          </View>
        </View>

        {kpis.length > 0 && (
          <View style={styles.kpiContainer}>
            {kpis.map((kpi, index) => (
              <View key={index} style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>{kpi.label}</Text>
                <Text style={styles.kpiValue}>{kpi.value}</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.sectionTitle}>{detailLabel}</Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            {columns.map((col, index) => (
              <View key={index} style={[styles.tableCol, { width: col.width || '20%' }]}>
                <Text style={styles.tableCellHeader}>{col.label}</Text>
              </View>
            ))}
          </View>
          {data.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.tableRow}>
              {columns.map((col, colIndex) => (
                <View key={colIndex} style={[styles.tableCol, { width: col.width || '20%' }]}>
                  <Text style={styles.tableCell}>{String(row[col.key] || '-')}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{footerText}</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) => (
            `${pageLabel} ${pageNumber} ${ofLabel} ${totalPages}`
          )} />
        </View>
      </Page>
    </Document>
  );
};

export default ReportPDF;