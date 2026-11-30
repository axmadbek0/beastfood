import { prisma } from '../database/prisma.js';
import { MENU_CATEGORIES } from '../constants/menuData.js';

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `item_${Date.now()}`;
}

export async function ensureInitialMenuSeeded() {
  const seededFlag = await prisma.botSession.findUnique({
    where: { key: '__menu_seeded__' },
  });
  if (seededFlag) return;

  const count = await prisma.category.count();
  if (count === 0) {
    for (let i = 0; i < MENU_CATEGORIES.length; i += 1) {
      const cat = MENU_CATEGORIES[i];
      await prisma.category.create({
        data: {
          slug: cat.id,
          title: cat.title,
          image: cat.image || null,
          sortOrder: i,
          items: {
            create: cat.items.map((item) => ({
              slug: item.id,
              name: item.name,
              price: item.price,
              description: item.description || '',
              image: item.image || null,
              isAvailable: true,
            })),
          },
        },
      });
    }
  }

  await prisma.botSession.upsert({
    where: { key: '__menu_seeded__' },
    update: { value: { seeded: true } },
    create: { key: '__menu_seeded__', value: { seeded: true } },
  });
}

export async function getCategoryById(id, { includeUnavailable = false } = {}) {
  const numId = Number(id);
  if (!Number.isFinite(numId)) return null;

  return prisma.category.findUnique({
    where: { id: numId },
    include: {
      items: {
        where: includeUnavailable ? undefined : { isAvailable: true },
        orderBy: { id: 'asc' },
      },
    },
  });
}

export async function getMenuItemById(id) {
  const numId = Number(id);
  if (!Number.isFinite(numId)) return null;

  return prisma.menuItem.findUnique({
    where: { id: numId },
  });
}

export async function getMenuCategories({ includeUnavailable = false } = {}) {
  await ensureInitialMenuSeeded();

  return prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: {
      items: {
        where: includeUnavailable ? undefined : { isAvailable: true },
        orderBy: { id: 'asc' },
      },
    },
  });
}

export async function createCategory({ title, image, sortOrder = 0 }) {
  const slug = `${slugify(title)}_${Date.now().toString().slice(-4)}`;
  return prisma.category.create({
    data: {
      slug,
      title: title.trim(),
      image: image?.trim() || null,
      sortOrder: Number(sortOrder) || 0,
    },
    include: { items: true },
  });
}

export async function deleteCategory(id) {
  return prisma.category.delete({ where: { id: Number(id) } });
}

export async function createMenuItem({ categoryId, name, price, description, image, isAvailable = true }) {
  const slug = `${slugify(name)}_${Date.now().toString().slice(-4)}`;
  return prisma.menuItem.create({
    data: {
      slug,
      categoryId: Number(categoryId),
      name: name.trim(),
      price: Math.round(Number(price)),
      description: (description || '').trim(),
      image: image?.trim() || null,
      isAvailable: Boolean(isAvailable),
    },
    include: { category: true },
  });
}

export async function updateMenuItem(id, data) {
  const payload = {};
  if (data.name !== undefined) payload.name = data.name.trim();
  if (data.price !== undefined) payload.price = Math.round(Number(data.price));
  if (data.description !== undefined) payload.description = data.description.trim();
  if (data.image !== undefined) payload.image = data.image?.trim() || null;
  if (data.categoryId !== undefined) payload.categoryId = Number(data.categoryId);
  if (data.isAvailable !== undefined) payload.isAvailable = Boolean(data.isAvailable);

  return prisma.menuItem.update({
    where: { id: Number(id) },
    data: payload,
    include: { category: true },
  });
}

export async function toggleMenuItemAvailability(id) {
  const existing = await prisma.menuItem.findUnique({ where: { id: Number(id) } });
  if (!existing) {
    throw new Error('Taom topilmadi');
  }

  return prisma.menuItem.update({
    where: { id: existing.id },
    data: { isAvailable: !existing.isAvailable },
    include: { category: true },
  });
}

export async function deleteMenuItem(id) {
  return prisma.menuItem.delete({ where: { id: Number(id) } });
}
