import * as XLSX from 'xlsx';

/**
 * Utilidad Senior para exportación de datos a Excel profesional
 * @param {Array} data - Arreglo de objetos con los datos
 * @param {string} fileName - Nombre del archivo (sin extensión)
 * @param {string} sheetName - Nombre de la hoja (default: 'Reporte')
 */
export const exportToExcel = (data, fileName, sheetName = 'Reporte') => {
  if (!data || data.length === 0) return;

  // 1. Crear el libro y la hoja
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  // 2. Personalizar encabezados (Convertir snake_case a Title Case si es posible)
  // Aunque json_to_sheet usa las keys, podemos editarlas si fuera necesario
  
  // 3. Ajustar anchos de columna automáticamente
  const colWidths = Object.keys(data[0]).map(key => ({
    wch: Math.max(
      key.length + 5,
      ...data.map(obj => obj[key]?.toString().length || 10)
    )
  }));
  ws['!cols'] = colWidths;

  // 4. Añadir la hoja al libro
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // 5. Generar archivo y descargar
  const fullFileName = `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fullFileName);
};

/**
 * Exportación avanzada con múltiples hojas
 * @param {Object} sheetsData - Objeto { 'Nombre Hoja': [data], ... }
 * @param {string} fileName - Nombre del archivo
 */
export const exportMultiSheetExcel = (sheetsData, fileName) => {
  const wb = XLSX.utils.book_new();

  Object.entries(sheetsData).forEach(([sheetName, data]) => {
    if (data && data.length > 0) {
      const ws = XLSX.utils.json_to_sheet(data);
      
      // Auto-width
      const colWidths = Object.keys(data[0]).map(key => ({
        wch: Math.max(key.length + 5, ...data.map(obj => obj[key]?.toString().length || 10))
      }));
      ws['!cols'] = colWidths;
      
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    }
  });

  const fullFileName = `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fullFileName);
};
