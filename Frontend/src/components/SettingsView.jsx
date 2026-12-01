import { useEffect, useState } from 'react';
import { Clock, MapPin, PauseCircle, Save, Truck } from 'lucide-react';
import { adminApi } from '../services/api';

export default function SettingsView({ onToast }) {
  const [form, setForm] = useState({
    deliveryEnabled: true,
    pickupEnabled: true,
    pickupAddress: 'BeastFood filiali (Markaz)',
    deliveryFee: 10000,
    freeDeliveryAbove: 150000,
    openTime: '09:00',
    closeTime: '23:00',
    isPaused: false,
    pauseMessage: 'Hozircha restoran tanaffusda. Tez orada qaytamiz!',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => {
        if (res.settings) {
          setForm({
            deliveryEnabled: res.settings.deliveryEnabled ?? true,
            pickupEnabled: res.settings.pickupEnabled ?? true,
            pickupAddress: res.settings.pickupAddress || 'BeastFood filiali (Markaz)',
            deliveryFee: res.settings.deliveryFee ?? 10000,
            freeDeliveryAbove: res.settings.freeDeliveryAbove ?? '',
            openTime: res.settings.openTime || '09:00',
            closeTime: res.settings.closeTime || '23:00',
            isPaused: Boolean(res.settings.isPaused),
            pauseMessage: res.settings.pauseMessage || '',
          });
        }
      })
      .catch((err) => onToast?.(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings(form);
      onToast?.('Sozlamalar muvaffaqiyatli saqlandi');
    } catch (error) {
      onToast?.(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-400">Sozlamalar yuklanmoqda...</div>;
  }

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-4">
      {/* Delivery Settings & Toggle */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 font-semibold">
            <Truck className="w-5 h-5 text-orange-500" />
            Yetkazib berish (Kuryer)
          </div>

          <button
            type="button"
            onClick={() => setForm({ ...form, deliveryEnabled: !form.deliveryEnabled })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              form.deliveryEnabled
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-100 text-red-700'
            }`}
          >
            {form.deliveryEnabled ? '🛵 Kuryer YOQILGAN' : "🚫 Kuryer O'CHIRILGAN"}
          </button>
        </div>

        {!form.deliveryEnabled && (
          <p className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-xl">
            Yetkazib berish o'chirilgan — mijozlar faqat "🏃 Borib olish" va o'z borish vaqtini tanlay oladilar.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Yetkazib berish narxi (so'm)
            </label>
            <input
              type="number"
              min="0"
              step="1000"
              disabled={!form.deliveryEnabled}
              value={form.deliveryFee}
              onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Qancha summadan keyin bepul? (bo'sh = yo'q)
            </label>
            <input
              type="number"
              min="0"
              step="5000"
              disabled={!form.deliveryEnabled}
              value={form.freeDeliveryAbove}
              onChange={(e) => setForm({ ...form, freeDeliveryAbove: e.target.value })}
              placeholder="150000"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Pickup Address */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-slate-900 font-semibold">
          <MapPin className="w-5 h-5 text-purple-500" />
          Borib olish (Olib ketish) manzili
        </div>
        <input
          type="text"
          value={form.pickupAddress}
          onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
          placeholder="BeastFood filiali (Markaz)"
          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
        />
      </div>

      {/* Working Hours */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-slate-900 font-semibold">
          <Clock className="w-5 h-5 text-blue-500" />
          Restoran ish vaqti
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ochilish soati</label>
            <input
              type="time"
              value={form.openTime}
              onChange={(e) => setForm({ ...form, openTime: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Yopilish soati</label>
            <input
              type="time"
              value={form.closeTime}
              onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Pause / Tanaffus Mode */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 font-semibold">
            <PauseCircle className="w-5 h-5 text-red-500" />
            Tanaffus rejimi (Bot va Mini App)
          </div>

          <button
            type="button"
            onClick={() => setForm({ ...form, isPaused: !form.isPaused })}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              form.isPaused
                ? 'bg-red-100 text-red-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {form.isPaused ? '⏸ Tanaffus YOQILGAN' : '▶️ Ishlayapti'}
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tanaffus vaqtidagi xabar
          </label>
          <input
            type="text"
            value={form.pauseMessage}
            onChange={(e) => setForm({ ...form, pauseMessage: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition"
      >
        <Save className="w-4 h-4" />
        {saving ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash'}
      </button>
    </form>
  );
}
