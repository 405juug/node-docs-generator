const shortTitles = [
  'Мышь беспроводная',
  'Клавиатура механическая',
  'Веб-камера Full HD',
  'Кабель HDMI 2 м',
  'Коврик для мыши',
  'USB-хаб на 4 порта',
];

const longTitles = [
  'Ноутбук игровой 15.6 дюймов, 16 ГБ ОЗУ, SSD 512 ГБ, дискретная видеокарта, подсветка',
  'Монитор 27 дюймов IPS, разрешение 2560x1440, частота 144 Гц, регулируемая подставка',
  'Док-станция Thunderbolt для ноутбука: два монитора 4K и зарядка до 96 Вт',
  'Внешний жёсткий диск портативный 2 ТБ USB 3.2 в ударопрочном алюминиевом корпусе',
  'Беспроводные наушники с шумоподавлением, до 30 часов работы, кейс для зарядки',
  'Офисное кресло эргономичное с поддержкой поясницы, подлокотниками и сетчатой спинкой',
];

const bigItems = Array.from({ length: 28 }, (_, i) => {
  const isLong = i % 3 === 0;
  const base = isLong
    ? longTitles[(i / 3) % longTitles.length]
    : shortTitles[i % shortTitles.length];
  return {
    title: isLong ? base : `${base} (модель ${i + 1})`,
    qty: (i % 4) + 1,
    price: 450 + i * 137.5,
  };
});

const orders = [
  {
    id: 1,
    number: 'INV-2026-001',
    date: '2026-12-01',
    customer: { name: 'Иванов Иван Иванович', email: 'ivanov@example.com' },
    status: 'paid',
    items: [
      { title: 'Ноутбук', qty: 2, price: 75000 },
      { title: 'Мышь беспроводная', qty: 2, price: 1290.5 },
      { title: 'Сумка для ноутбука', qty: 1, price: 3490 },
    ],
  },
  {
    id: 2,
    number: 'INV-2026-002',
    date: '2026-12-05',
    customer: { name: 'Петрова Мария Сергеевна', email: 'petrova@example.com' },
    status: 'new',
    items: bigItems,
  },
  {
    id: 3,
    number: 'INV-2026-003',
    date: '2026-12-09',
    customer: { name: 'Сидоров Алексей Петрович', email: 'sidorov@example.com' },
    status: 'cancelled',
    items: [
      { title: 'Планшет 10 дюймов', qty: 1, price: 32990 },
      { title: 'Чехол для планшета', qty: 1, price: 1190 },
    ],
  },
  {
    id: 4,
    number: 'INV-2026-004',
    date: '2026-12-12',
    customer: { name: 'Кузнецова Анна Дмитриевна', email: 'kuznetsova@example.com' },
    status: 'paid',
    items: [
      { title: 'Принтер лазерный монохромный', qty: 1, price: 14500 },
      { title: 'Картридж оригинальный', qty: 3, price: 2800 },
      { title: 'Бумага А4, 500 листов', qty: 10, price: 420 },
      { title: 'Степлер настольный', qty: 2, price: 350 },
    ],
  },
];

const orderTotal = (order) =>
  order.items.reduce((sum, item) => sum + item.qty * item.price, 0);

const STATUS_LABELS = { new: 'Новый', paid: 'Оплачен', cancelled: 'Отменён' };

module.exports = { orders, orderTotal, STATUS_LABELS };