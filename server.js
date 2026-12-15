const express = require('express');
const path = require('path');
const { orders } = require('./data/orders');
const { streamOrderPdf } = require('./services/pdfService');
const { streamOrdersExcel } = require('./services/excelService');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

const filterByStatus = (status) =>
  status ? orders.filter((o) => o.status === status) : orders;

app.get('/api/orders', (req, res) => {
  res.json(filterByStatus(req.query.status));
});

app.get('/api/orders/export/xlsx', async (req, res) => {
  const list = filterByStatus(req.query.status);
  if (list.length === 0) {
    return res.status(404).json({ error: 'Нет заказов для экспорта' });
  }

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="orders-report.xlsx"');
  try {
    await streamOrdersExcel(list, res);
  } catch (err) {
    console.error('Ошибка генерации Excel:', err);
    if (!res.headersSent) res.status(500).json({ error: 'Ошибка генерации Excel' });
    else res.destroy();
  }
});

app.get('/api/orders/:id', (req, res) => {
  const order = orders.find((o) => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Заказ не найден' });
  res.json(order);
});

app.get('/api/orders/:id/pdf', async (req, res) => {
  const order = orders.find((o) => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Заказ не найден' });

  const disposition = req.query.download ? 'attachment' : 'inline';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="order-${order.number}.pdf"`);

  const verifyUrl = `${req.protocol}://${req.get('host')}/api/orders/${order.id}`;
  try {
    await streamOrderPdf(order, verifyUrl, res);
  } catch (err) {
    console.error('Ошибка генерации PDF:', err);
    if (!res.headersSent) {
      res.removeHeader('Content-Disposition');
      res.status(500).json({ error: 'Ошибка генерации PDF' });
    } else {
      res.destroy();
    }
  }
});

app.listen(PORT, () => console.log(`Сервер: http://localhost:${PORT}`));