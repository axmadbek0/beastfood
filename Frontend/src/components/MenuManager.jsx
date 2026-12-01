import { useEffect, useState } from 'react';
import { Edit2, FolderPlus, Plus, Trash2, X } from 'lucide-react';
import { adminApi } from '../services/api';
import { formatPrice } from '../utils/sound';

const EMPTY_ITEM_FORM = {
  id: null,
  categoryId: '',
  name: '',
  price: '',
  description: '',
  image: '',
  isAvailable: true,
};

export default function MenuManager({ onToast }) {
  const [categories, setCategories] = useState([]);
  const [selectedCatId, setSelectedCatId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showItemModal, setShowItemModal] = useState(false);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [newCatTitle, setNewCatTitle] = useState('');
  const [showCatForm, setShowCatForm] = useState(false);

  const loadMenu = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getMenu();
      setCategories(res.categories || []);
    } catch (error) {
      onToast?.(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const openCreateItem = () => {
    setItemForm({
      ...EMPTY_ITEM_FORM,
      categoryId: categories[0]?.id || '',
    });
    setShowItemModal(true);
  };

  const openEditItem = (item) => {
    setItemForm({
      id: item.id,
      categoryId: item.categoryId,
      name: item.name,
      price: String(item.price),
      description: item.description || '',
      image: item.image || '',
      isAvailable: item.isAvailable,
    });
    setShowItemModal(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    try {
      if (itemForm.id) {
        await adminApi.updateItem(itemForm.id, itemForm);
        onToast?.('Taom muvaffaqiyatli yangilandi');
      } else {
        await adminApi.createItem(itemForm);
        onToast?.("Yangi taom qo'shildi");
      }
      setShowItemModal(false);
      await loadMenu();
    } catch (error) {
      onToast?.(error.message, 'error');
    }
  };

  const handleToggleStopList = async (item) => {
    try {
      const res = await adminApi.toggleItemStopList(item.id);
      setCategories((prev) =>
        prev.map((cat) => ({
          ...cat,
          items: cat.items.map((it) => (it.id === item.id ? res.item : it)),
        }))
      );
      onToast?.(
        res.item.isAvailable
          ? `✅ ${res.item.name} sotuvga qaytarildi`
          : `⛔️ ${res.item.name} Stop-listga tushirildi`
      );
    } catch (error) {
      onToast?.(error.message, 'error');
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`"${item.name}" taomini o'chirishni tasdiqlaysizmi?`)) return;
    try {
      await adminApi.deleteItem(item.id);
      onToast?.("Taom o'chirildi");
      await loadMenu();
    } catch (error) {
      onToast?.(error.message, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatTitle.trim()) return;
    try {
      await adminApi.createCategory({ title: newCatTitle });
      setNewCatTitle('');
      setShowCatForm(false);
      onToast?.("Yangi kategoriya qo'shildi");
      await loadMenu();
    } catch (error) {
      onToast?.(error.message, 'error');
    }
  };

  const visibleItems = categories
    .filter((c) => selectedCatId === 'all' || c.id === Number(selectedCatId))
    .flatMap((c) => c.items.map((item) => ({ ...item, categoryTitle: c.title })));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Menyu va Stop-list</h2>
          <p className="text-xs text-slate-500">
            Stop-list yoqilgan taomlar Mini App va Telegram botda darhol yopiladi
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCatForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
          >
            <FolderPlus className="w-4 h-4" />
            Kategoriya
          </button>
          <button
            onClick={openCreateItem}
            disabled={categories.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50 transition"
          >
            <Plus className="w-4 h-4" />
            Yangi taom
          </button>
        </div>
      </div>

      {/* Inline New Category Form */}
      {showCatForm && (
        <form
          onSubmit={handleCreateCategory}
          className="flex flex-wrap items-center gap-2 bg-white p-3.5 rounded-2xl border border-slate-200"
        >
          <input
            type="text"
            value={newCatTitle}
            onChange={(e) => setNewCatTitle(e.target.value)}
            placeholder="Masalan: 🍟 Gazaklar"
            className="flex-1 min-w-[200px] px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-orange-500"
            required
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium rounded-xl bg-slate-900 text-white hover:bg-slate-800"
          >
            Saqlash
          </button>
        </form>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCatId('all')}
          className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition ${
            selectedCatId === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Barchasi
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCatId(cat.id)}
            className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition ${
              selectedCatId === cat.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat.title} ({cat.items.length})
          </button>
        ))}
      </div>

      {/* Items Grid */}
      {loading ? (
        <div className="text-center py-12 text-sm text-slate-400">Yuklanmoqda...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border overflow-hidden shadow-xs flex flex-col ${
                item.isAvailable ? 'border-slate-200/80' : 'border-red-200 bg-red-50/20'
              }`}
            >
              <div className="relative h-40 bg-slate-100">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className={`w-full h-full object-cover ${!item.isAvailable ? 'grayscale opacity-60' : ''}`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                    Rasm yo'q
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur text-slate-700">
                  {item.categoryTitle}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{item.name}</h3>
                    <span className="font-bold text-orange-600 text-sm whitespace-nowrap">
                      {formatPrice(item.price)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {item.description || "Tavsif kiritilmagan"}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  {/* Stop-list Toggle */}
                  <button
                    onClick={() => handleToggleStopList(item)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      item.isAvailable
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.isAvailable ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                    {item.isAvailable ? 'Mavjud' : 'Tugagan (Stop)'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditItem(item)}
                      className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      title="Tahrirlash"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      title="O'chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                {itemForm.id ? 'Taomni tahrirlash' : "Yangi taom qo'shish"}
              </h3>
              <button
                onClick={() => setShowItemModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kategoriya</label>
                <select
                  value={itemForm.categoryId}
                  onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Taom nomi</label>
                <input
                  type="text"
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="Masalan: Double Beast Burger"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Narxi (so'm)</label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={itemForm.price}
                  onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                  placeholder="38000"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Rasm URL</label>
                <input
                  type="url"
                  value={itemForm.image}
                  onChange={(e) => setItemForm({ ...itemForm, image: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tarkibi / Tavsifi</label>
                <textarea
                  rows={2}
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  placeholder="Mol go'shti, pishloq, maxsus sous"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 text-sm rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-orange-500 text-white hover:bg-orange-600"
                >
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
