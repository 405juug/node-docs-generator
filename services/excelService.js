const ExcelJS = require('exceljs');
const { orderTotal, STATUS_LABELS } = require('../data/orders');

const MONEY_FMT = '#,##0.00 "₽"';
const THIN = { style: 'thin', color: { argb: 'FFBBBBBB' } };
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };

function styleHeader(sheet) {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.alignment = { vertical: 'middle' };
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F1F1F' } };
    cell.border = BORDER;
  });
}

function addBorders(sheet) {
  sheet.eachRow((row) => {
    row.eachCell({ includeEmpty: false }, (cell) => { cell.border = BORDER; });
  });
}

function styleTotalRow(row) {
  row.font = { bold: true };
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEFEF' } };
  });
}

function autoFitColumns(sheet) {
  sheet.columns.forEach((column) => {
    let max = String(column.header || '').length;
    column.eachCell({ includeEmpty: false }, (cell) => {
      const value = cell.value;
      let len;
      if (value && typeof value === 'object' && 'formula' in value) {
        len = 14;
      } else if (value instanceof Date) {
        len = 10;
      } else if (typeof value === 'number') {
        len = value.toLocaleString('ru-RU', { minimumFractionDigits: 2 }).length + 2;
      } else {
        len = String(value ?? '').length;
      }
      if (len > max) max = len;
    });
    column.width = Math.min(Math.max(max + 2, 10), 50);
  });
}

async function streamOrdersExcel(orders, res) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Docs Generator';
  workbook.created = new Date();

  const summary = workbook.addWorksheet('Сводка по заказам', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  summary.columns = [
    { header: 'Номер', key: 'number' },
    { header: 'Дата', key: 'date' },
    { header: 'Клиент', key: 'customer' },
    { header: 'Статус', key: 'status' },
    { header: 'Позиций', key: 'itemsCount' },
    { header: 'Итоговая сумма', key: 'total' },
  ];

  orders.forEach((o) => {
    summary.addRow({
      number: o.number,
      date: new Date(o.date),
      customer: o.customer.name,
      status: STATUS_LABELS[o.status] || o.status,
      itemsCount: o.items.length,
      total: Number(orderTotal(o)),
    });
  });

  const lastSummary = orders.length + 1;
  const grandTotal = orders.reduce((s, o) => s + orderTotal(o), 0);
  const grandItems = orders.reduce((s, o) => s + o.items.length, 0);

  const totalRow = summary.addRow({});
  totalRow.getCell('number').value = 'Итого';
  totalRow.getCell('date').value = { formula: `COUNTA(A2:A${lastSummary})`, result: orders.length };
  totalRow.getCell('itemsCount').value = { formula: `SUM(E2:E${lastSummary})`, result: grandItems };
  totalRow.getCell('total').value = { formula: `SUM(F2:F${lastSummary})`, result: grandTotal };

  summary.getColumn('date').numFmt = 'dd.mm.yyyy';
  totalRow.getCell('date').numFmt = '0 "заказ(ов)"';
  summary.getColumn('total').numFmt = MONEY_FMT;
  styleHeader(summary);
  addBorders(summary);
  styleTotalRow(totalRow);
  summary.autoFilter = `A1:F${lastSummary}`;
  autoFitColumns(summary);

  const details = workbook.addWorksheet('Детализация позиций', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  details.columns = [
    { header: '№ заказа', key: 'number' },
    { header: 'Позиция', key: 'title' },
    { header: 'Кол-во', key: 'qty' },
    { header: 'Цена', key: 'price' },
    { header: 'Сумма', key: 'total' },
  ];

  let rowIndex = 2;
  let detailsSum = 0;
  orders.forEach((o) => {
    o.items.forEach((item) => {
      const qty = Number(item.qty);
      const price = Number(item.price);
      details.addRow({
        number: o.number,
        title: item.title,
        qty,
        price,
        total: { formula: `C${rowIndex}*D${rowIndex}`, result: qty * price },
      });
      detailsSum += qty * price;
      rowIndex++;
    });
  });

  const lastDetail = rowIndex - 1;
  const detailsTotal = details.addRow({});
  detailsTotal.getCell('number').value = 'Итого';
  detailsTotal.getCell('total').value = { formula: `SUM(E2:E${lastDetail})`, result: detailsSum };

  details.getColumn('price').numFmt = MONEY_FMT;
  details.getColumn('total').numFmt = MONEY_FMT;
  styleHeader(details);
  addBorders(details);
  styleTotalRow(detailsTotal);
  details.autoFilter = `A1:E${lastDetail}`;
  autoFitColumns(details);

  await workbook.xlsx.write(res);
  res.end();
}

module.exports = { streamOrdersExcel };