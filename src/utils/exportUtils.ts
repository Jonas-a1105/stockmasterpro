import * as XLSX from 'xlsx';

export const exportToExcel = (
  data: Record<string, unknown>[],
  fileName: string,
  sheetName: string = 'Reporte'
): void => {
  if (!data || data.length === 0) return;

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  const colWidths = Object.keys(data[0]).map((key) => ({
    wch: Math.max(
      key.length + 5,
      ...data.map((obj) => (obj[key]?.toString().length || 10))
    ),
  }));
  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const fullFileName = `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fullFileName);
};

export const exportMultiSheetExcel = (
  sheetsData: Record<string, Record<string, unknown>[]>,
  fileName: string
): void => {
  const wb = XLSX.utils.book_new();

  Object.entries(sheetsData).forEach(([sheetName, data]) => {
    if (data && data.length > 0) {
      const ws = XLSX.utils.json_to_sheet(data);

      const colWidths = Object.keys(data[0]).map((key) => ({
        wch: Math.max(
          key.length + 5,
          ...data.map((obj) => (obj[key]?.toString().length || 10))
        ),
      }));
      ws['!cols'] = colWidths;

      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  });

  const fullFileName = `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fullFileName);
};
