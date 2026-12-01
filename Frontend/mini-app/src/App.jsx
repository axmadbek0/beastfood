import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || '';
const PICKUP_TIMES = ['15 daqiqada', '30 daqiqada', '45 daqiqada', '1 soatda'];

function formatPrice(amount) {
  const num = Math.round(Number(amount) || 0);
  return `${num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

export default function App() {
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [activeCatId, setActiveCatId] = useState(null);
  const [cart, setCart] = useState({});
  const [fulfillmentType, setFulfillmentType] = useState('DELIVERY');
  const [pickupTime, setPickupTime] = useState('30 daqiqada');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    tg?.ready();
    tg?.expand();

    fetch(`${API_BASE}/api/public/menu`)
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setCategories(data.categories || []);
          setSettings(data.settings || null);
          if (data.settings && data.settings.deliveryEnabled === false) {
            setFulfillmentType('PICKUP');
          }
          if (data.categories?.length > 0) {
            setActiveCatId(data.categories[0].id);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const addItem = (item) => {
    setCart((prev) => ({
      ...prev,
      [item.id]: {
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: (prev[item.id]?.quantity || 0) + 1,
      },
    }));
  };

  const decItem = (itemId) => {
    setCart((prev) => {
      const next = { ...prev };
      if (!next[itemId]) return prev;
      if (next[itemId].quantity <= 1) delete next[itemId];
      else next[itemId] = { ...next[itemId], quantity: next[itemId].quantity - 1 };
      return next;
    });
  };

  const cartItems = Object.values(cart);
  const itemsTotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryEnabled = settings?.deliveryEnabled !== false;
  const effectiveType = deliveryEnabled ? fulfillmentType : 'PICKUP';

  const deliveryFee =
    effectiveType === 'DELIVERY' && settings && itemsTotal > 0
      ? settings.freeDeliveryAbove && itemsTotal >= settings.freeDeliveryAbove
        ? 0
        : settings.deliveryFee || 0
      : 0;
  const grandTotal = itemsTotal + deliveryFee;

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    const payload = {
      items: cartItems.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity })),
      totalPrice: itemsTotal,
      fulfillmentType: effectiveType,
      pickupTime: effectiveType === 'PICKUP' ? pickupTime : null,
    };

    const tg = window.Telegram?.WebApp;
    if (tg?.initData) {
      tg.sendData(JSON.stringify(payload));
      tg.close();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const telegramId = params.get('telegramId');
    if (telegramId) {
      await fetch(`${API_BASE}/api/orders/webapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramId, ...payload }),
      });
      alert('Buyurtma botga yuborildi!');
    } else {
      alert("Telegram ilovasi ichidan oching yoki ?telegramId=... bering.");
    }
    setSubmitting(false);
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-400">Menyu yuklanmoqda...</div>;
  }

  if (settings?.isPaused) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 max-w-sm space-y-2">
          <div className="text-3xl">⏸</div>
          <h1 className="font-bold text-slate-900">Restoran tanaffusda</h1>
          <p className="text-sm text-slate-500">{settings.pauseMessage}</p>
        </div>
      </div>
    );
  }

  const activeCategory = categories.find((c) => c.id === activeCatId) || categories[0];

  return (
    <div className="min-h-screen pb-44 bg-slate-50">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div>
          <h1 className="font-bold text-lg text-slate-900">🍔 BeastFood</h1>
          <p className="text-xs text-slate-500">
            Ish vaqti: {settings?.openTime || '09:00'} - {settings?.closeTime || '23:00'} • 💵 Naqd
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pt-3 pb-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCatId(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                activeCategory?.id === cat.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>
      </header>

      <main className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {activeCategory?.items?.map((item) => {
          const qty = cart[item.id]?.quantity || 0;
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col"
            >
              {item.image && (
                <img src={item.image} alt={item.name} className="h-36 w-full object-cover" />
              )}
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">{item.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-orange-600 text-sm">
                    {formatPrice(item.price)}
                  </span>

                  {qty === 0 ? (
                    <button
                      onClick={() => addItem(item)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                    >
                      + Qo'shish
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1">
                      <button
                        onClick={() => decItem(item.id)}
                        className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shadow-xs"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold px-1">{qty}</span>
                      <button
                        onClick={() => addItem(item)}
                        className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </main>

      {cartItems.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 shadow-lg space-y-3">
          {/* Delivery vs Pickup Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!deliveryEnabled}
              onClick={() => setFulfillmentType('DELIVERY')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                effectiveType === 'DELIVERY'
                  ? 'bg-orange-50 border-orange-500 text-orange-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              } disabled:opacity-40`}
            >
              🛵 Kuryer {!deliveryEnabled ? "(o'chirilgan)" : ''}
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentType('PICKUP')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                effectiveType === 'PICKUP'
                  ? 'bg-purple-50 border-purple-500 text-purple-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              🏃 Borib olish
            </button>
          </div>

          {effectiveType === 'PICKUP' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {PICKUP_TIMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPickupTime(t)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap border ${
                      pickupTime === t
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    🕒 {t}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 font-medium">Yoki aniq soatni tanlang:</span>
                <input
                  type="time"
                  value={/^\d{2}:\d{2}$/.test(pickupTime) ? pickupTime : ''}
                  onChange={(e) => e.target.value && setPickupTime(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50"
                />
              </div>
            </div>
          )}

          <button
            disabled={submitting}
            onClick={handleCheckout}
            className="w-full py-3.5 px-4 rounded-2xl bg-orange-500 text-white font-semibold text-sm flex items-center justify-between shadow-md active:scale-[0.99] transition"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              Buyurtma berish ({cartItems.reduce((s, i) => s + i.quantity, 0)} ta)
            </span>
            <span>{formatPrice(grandTotal)}</span>
          </button>
        </div>
      )}
    </div>
  );
}
