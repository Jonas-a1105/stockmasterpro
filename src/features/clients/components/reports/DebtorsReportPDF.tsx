import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

interface ClientTransaction {
  fecha?: string | Date;
  fechaVencimiento?: string | Date;
}

interface DebtorsReportPDFProps {
  data?: Array<{
    id?: number | string;
    nombre: string;
    rif?: string;
    saldo: number;
    client_transactions?: ClientTransaction[];
  }>;
  totalDebt?: string | number;
  debtorCount?: number | string;
  currentDate?: string;
  t?: (key: string) => string;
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
    color: '#E11D48',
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
    backgroundColor: '#FFF1F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFE4E6',
  },
  kpiLabel: {
    fontSize: 9,
    color: '#9F1239',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E11D48',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 15,
    paddingLeft: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#E11D48',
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
    alignItems: 'center',
    minHeight: 30,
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
  overdueCell: {
    color: '#E11D48',
    fontWeight: 'bold',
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

export const DebtorsReportPDF = ({ 
  data = [], 
  totalDebt, 
  debtorCount, 
  currentDate,
  t 
}: DebtorsReportPDFProps) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon} />
            <Text style={styles.companyName}>StockMaster Pro</Text>
          </View>
          <View style={styles.reportMeta}>
            <Text style={styles.reportTitle}>REPORTES DE CUENTAS POR COBRAR</Text>
            <Text style={styles.reportDate}>{currentDate}</Text>
          </View>
        </View>

        <View style={styles.kpiContainer}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TOTAL POR COBRAR</Text>
            <Text style={styles.kpiValue}>{totalDebt}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>CLIENTES DEUDORES</Text>
            <Text style={styles.kpiValue}>{debtorCount}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Desglose de Deudores</Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <View style={[styles.tableCol, { width: '35%' }]}>
              <Text style={styles.tableCellHeader}>CLIENTE</Text>
            </View>
            <View style={[styles.tableCol, { width: '20%' }]}>
              <Text style={styles.tableCellHeader}>SALDO PENDIENTE</Text>
            </View>
            <View style={[styles.tableCol, { width: '25%' }]}>
              <Text style={styles.tableCellHeader}>ÚLTIMO CRÉDITO</Text>
            </View>
            <View style={[styles.tableCol, { width: '20%' }]}>
              <Text style={styles.tableCellHeader}>VENCIMIENTO</Text>
            </View>
          </View>

          {data.map((client, index) => {
            const lastTx = client.client_transactions?.[0];
            const isOverdue = lastTx?.fechaVencimiento && new Date(lastTx.fechaVencimiento as string) < new Date();
            
            return (
              <View key={index} style={styles.tableRow}>
                <View style={[styles.tableCol, { width: '35%' }]}>
                  <Text style={styles.tableCell}>{client.nombre}</Text>
                  <Text style={[styles.tableCell, { fontSize: 7, color: '#94A3B8' }]}>{client.rif || 'Sin RIF'}</Text>
                </View>
                <View style={[styles.tableCol, { width: '20%' }]}>
                  <Text style={[styles.tableCell, { fontWeight: 'bold', color: '#0F172A' }]}>
                    {client.saldo.toLocaleString('es-VE', { style: 'currency', currency: 'USD' })}
                  </Text>
                </View>
                <View style={[styles.tableCol, { width: '25%' }]}>
                  <Text style={styles.tableCell}>
                    {lastTx ? new Date(lastTx.fecha as string).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
                <View style={[styles.tableCol, { width: '20%' }]}>
                  <Text style={[styles.tableCell, isOverdue ? styles.overdueCell : {}]}>
                    {lastTx?.fechaVencimiento ? new Date(lastTx.fechaVencimiento as string).toLocaleDateString() : 'Inmediato'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>StockMaster Pro - Gestión Automatizada de Cobranza</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) => (
            `Página ${pageNumber} de ${totalPages}`
          )} />
        </View>
      </Page>
    </Document>
  );
};

export default DebtorsReportPDF;