const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { orderTotal, STATUS_LABELS } = require('../data/orders');

const FONT_REGULAR = path.join(__dirname, '..', 'fonts', 'regular.ttf');
const FONT_BOLD = path.join(__dirname, '..', 'fonts', 'bold.ttf');

const MARGIN = 40;

const COLUMNS = [
  { title: '№', x: 40, width: 30, align: 'left' },
  { title: 'Наименование', x: 70, width: 245, align: 'left' },
  { title: 'Кол-во', x: 315, width: 50, align: 'right' },
  { title: 'Цена', x: 365, width: 90, align: 'right' },
  { title: 'Сумма', x: 455, width: 100, align: 'right' },
];
const TABLE_X = 40;
const TABLE_WIDTH = 515;
const CELL_PAD = 5;

const money = (value) =>
  new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + ' руб.';

async function streamOrderPdf(order, verifyUrl, res) {
  const qrBuffer = await QRCode.toBuffer(verifyUrl, { width: 140, margin: 1 });

  const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true });
  doc.registerFont('Regular', FONT_REGULAR);
  doc.registerFont('Bold', FONT_BOLD);

  const finished = new Promise((resolve, reject) => {
    res.on('finish', resolve);
    res.on('close', resolve);
    doc.on('error', reject);
  });
  doc.pipe(res);

  doc.font('Bold').fontSize(20).fillColor('#000000')
    .text(`Счёт № ${order.number}`, MARGIN, MARGIN, { width: 360 });
  doc.font('Regular').fontSize(11).moveDown(0.5);
  doc.text(`Дата: ${order.date}`, { width: 360 });
  doc.text(`Клиент: ${order.customer.name}`, { width: 360 });
  doc.text(`Email: ${order.customer.email}`, { width: 360 });
  doc.text(`Статус: ${STATUS_LABELS[order.status] || order.status}`, { width: 360 });

  const qrSize = 100;
  const qrX = doc.page.width - MARGIN - qrSize;
  doc.image(qrBuffer, qrX, MARGIN, { fit: [qrSize, qrSize] });
  doc.font('Regular').fontSize(8).fillColor('#666666')
    .text('Проверить заказ', qrX, MARGIN + qrSize + 2, { width: qrSize, align: 'center', lineBreak: false });
  doc.fillColor('#000000');

  const bottomLimit = () => doc.page.height - doc.page.margins.bottom - 30;

  function drawTableHeader(y) {
    const h = 24;
    doc.rect(TABLE_X, y, TABLE_WIDTH, h).fill('#1f1f1f');
    doc.font('Bold').fontSize(10).fillColor('#ffffff');
    for (const col of COLUMNS) {
      doc.text(col.title, col.x + CELL_PAD, y + 7, {
        width: col.width - CELL_PAD * 2, align: col.align, lineBreak: false,
      });
    }
    doc.fillColor('#000000');
    return y + h;
  }

  let y = Math.max(doc.y, MARGIN + qrSize + 20) + 15;
  y = drawTableHeader(y);

  order.items.forEach((item, index) => {
    doc.font('Regular').fontSize(10);
    const titleWidth = COLUMNS[1].width - CELL_PAD * 2;
    const textHeight = doc.heightOfString(item.title, { width: titleWidth });
    const rowHeight = Math.max(textHeight + 10, 22);

    if (y + rowHeight > bottomLimit()) {
      doc.addPage();
      y = drawTableHeader(doc.page.margins.top);
    }

    // Зебра
    if (index % 2 === 1) {
      doc.rect(TABLE_X, y, TABLE_WIDTH, rowHeight).fill('#f1f1f1');
      doc.fillColor('#000000');
    }

    const cells = [
      String(index + 1),
      item.title,
      String(item.qty),
      money(item.price),
      money(item.qty * item.price),
    ];
    doc.font('Regular').fontSize(10).fillColor('#000000');
    COLUMNS.forEach((col, i) => {
      doc.text(cells[i], col.x + CELL_PAD, y + 5, {
        width: col.width - CELL_PAD * 2, align: col.align,
      });
    });

    doc.moveTo(TABLE_X, y + rowHeight).lineTo(TABLE_X + TABLE_WIDTH, y + rowHeight)
      .lineWidth(0.5).strokeColor('#cccccc').stroke();
    y += rowHeight;
  });

  const totalBlockHeight = 50;
  if (y + totalBlockHeight > bottomLimit()) {
    doc.addPage();
    y = doc.page.margins.top;
  }
  y += 12;
  doc.font('Bold').fontSize(16).fillColor('#000000')
    .text(`ИТОГО: ${money(orderTotal(order))}`, TABLE_X, y, {
      width: TABLE_WIDTH, align: 'right', lineBreak: false,
    });

  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;
    doc.font('Regular').fontSize(9).fillColor('#666666').text(
      `Страница ${i + 1} из ${count}`,
      MARGIN,
      doc.page.height - 30,
      { align: 'center', width: doc.page.width - MARGIN * 2, lineBreak: false }
    );
  }

  doc.end();
  await finished;
}

module.exports = { streamOrderPdf };