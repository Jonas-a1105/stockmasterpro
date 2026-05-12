import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

interface SupplierTransaction {
  fecha?: string | Date;
  fechaVencimiento?: string | Date;
}

interface SupplierDebtReportPDFProps {
  data?: Array<{
    id?: number | string;
    nombre: string;
    rif?: string;
    saldo: number;
    supplier_transactions?: SupplierTransaction[];
  }>;
  totalOwed?: string | number;
  supplierCount?: number | string;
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
    color: '#2563EB',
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
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  kpiLabel: {
    fontSize: 9,
    color: '#075985',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0369A1',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 15,
    paddingLeft: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#2563EB',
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

export const SupplierDebtReportPDF = ({ 
  data = [], 
  totalOwed, 
  supplierCount, 
  currentDate,
  t 
}: SupplierDebtReportPDFProps) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon} />
            <Text style={styles.companyName}>StockMaster Pro</Text>
          </View>
          <View style={styles.reportMeta}>
            <Text style={styles.reportTitle}>REPORTE DE CUENTAS POR PAGAR (PROVEEDORES)</Text>
            <Text style={styles.reportDate}>{currentDate}</Text>
          </View>
        </View>

        <View style={styles.kpiContainer}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TOTAL POR PAGAR</Text>
            <Text style={styles.kpiValue}>{totalOwed}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>PROVEEDORES CON DEUDA</Text>
            <Text style={styles.kpiValue}>{supplierCount}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Desglose de Deudas a Proveedores</Text>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <View style={[styles.tableCol, { width: '35%' }]}>
              <Text style={styles.tableCellHeader}>PROVEEDOR</Text>
            </View>
            <View style={[styles.tableCol, { width: '20%' }]}>
              <Text style={styles.tableCellHeader}>SALDO PENDIENTE</Text>
            </View>
            <View style={[styles.tableCol, { width: '25%' }]}>
              <Text style={styles.tableCellHeader}>ÚLTIMA COMPRA</Text>
            </View>
            <View style={[styles.tableCol, { width: '20%' }]}>
              <Text style={styles.tableCellHeader}>VENCIMIENTO</Text>
            </View>
          </View>

          {data.map((supplier, index) => {
            const lastTx = supplier.supplier_transactions?.[0];
            const isOverdue = lastTx?.fechaVencimiento && new Date(lastTx.fechaVencimiento as string) < new Date();
            
            return (
              <View key={index} style={styles.tableRow}>
                <View style={[styles.tableCol, { width: '35%' }]}>
                  <Text style={styles.tableCell}>{supplier.nombre}</Text>
                  <Text style={[styles.tableCell, { fontSize: 7, color: '#94A3B8' }]}>{supplier.rif || 'Sin RIF'}</Text>
                </View>
                <View style={[styles.tableCol, { width: '20%' }]}>
                  <Text style={[styles.tableCell, { fontWeight: 'bold', color: '#0F172A' }]}>
                    {supplier.saldo.toLocaleString('es-VE', { style: 'currency', currency: 'USD' })}
                  </Text>
                </View>
                <View style={[styles.tableCol, { width: '25%' }]}>
                  <Text style={styles.tableCell}>
                    {lastTx ? new Date(lastTx.fecha as string).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
                <View style={[styles.tableCol, { width: '20%' }]}>
                  <Text style={[styles.tableCell, isOverdue ? styles.overdueCell : {}]}>
                    {lastTx?.fechaVencimiento ? new Date(lastTx.fechaVencimiento as string).toLocaleDateString() : 'Contado'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>StockMaster Pro - Gestión de Pasivos y Proveedores</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) => (
            `Página ${pageNumber} de ${totalPages}`
          )} />
        </View>
      </Page>
    </Document>
  );
};

export default SupplierDebtReportPDF;