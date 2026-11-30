export const MENU_CATEGORIES = [
  {
    id: 'burgers',
    title: '🍔 Burgerlar',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
    items: [
      {
        id: 'beast_burger',
        name: 'Beast Burger',
        price: 38000,
        description: 'Ikki qavat mol go‘shti, pishloq, maxsus sous',
        image: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'cheese_burger',
        name: 'Chizburger',
        price: 30000,
        description: 'Mol go‘shti kotleti, cheddar pishloq',
        image: 'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'chicken_burger',
        name: 'Chiken Burger',
        price: 28000,
        description: 'Qarsildoq tovuq filesi, salat bargi',
        image: 'https://images.unsplash.com/photo-1615557960916-5f4791effe9d?auto=format&fit=crop&w=900&q=80',
      },
    ],
  },
  {
    id: 'lavash',
    title: '🌯 Lavash va Donar',
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
    items: [
      {
        id: 'beef_lavash',
        name: 'Mol go‘shtli Lavash',
        price: 32000,
        description: 'Standart lavash, pomidor, bodring, sous',
        image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'cheese_lavash',
        name: 'Pishloqli Lavash',
        price: 35000,
        description: 'Mol go‘shti va eritilgan pishloq bilan',
        image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'donar_box',
        name: 'Donar Box',
        price: 42000,
        description: 'Go‘sht, fri kartoshkasi, salat va sous',
        image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?auto=format&fit=crop&w=900&q=80',
      },
    ],
  },
  {
    id: 'pizza',
    title: '🍕 Pitsalar',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
    items: [
      {
        id: 'pepperoni',
        name: 'Pepperoni (30 sm)',
        price: 72000,
        description: 'Pepperoni kolbasa, motsarella pishlog‘i',
        image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'margherita',
        name: 'Margarita (30 sm)',
        price: 58000,
        description: 'Motsarella, pomidor sousi, rayhon',
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'meat_mix',
        name: 'Go‘shtli Assorti (30 sm)',
        price: 82000,
        description: 'Mol go‘shti, tovuq, kolbasa, motsarella',
        image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80',
      },
    ],
  },
  {
    id: 'drinks',
    title: '🥤 Ichimliklar',
    image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=80',
    items: [
      {
        id: 'cola_05',
        name: 'Coca-Cola 0.5L',
        price: 10000,
        description: 'Salqin gazlangan ichimlik',
        image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'fanta_05',
        name: 'Fanta 0.5L',
        price: 10000,
        description: 'Apelsin ta’mli ichimlik',
        image: 'https://images.unsplash.com/photo-1624517452488-04869289c4ca?auto=format&fit=crop&w=900&q=80',
      },
      {
        id: 'water_05',
        name: 'Gazsiz suv 0.5L',
        price: 4000,
        description: 'Toza ichimlik suvi',
        image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=80',
      },
    ],
  },
];

export function findCategoryById(categoryId) {
  return MENU_CATEGORIES.find((cat) => cat.id === categoryId) || null;
}

export function findMenuItemById(itemId) {
  for (const cat of MENU_CATEGORIES) {
    const found = cat.items.find((item) => item.id === itemId);
    if (found) return { ...found, categoryId: cat.id };
  }
  return null;
}
