import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  RefreshCw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { formatPrice, playNewOrderSound } from '../utils/sound';

const KANBAN_COLUMNS = [
  {
    id: 'NEW',
    title: '🆕 Yangi',
    statuses: ['NEW'],
    accent: 'border-t-blue-500',
    badge: 'bg-blue-50 text-blue-700',
    nextStatus: 'PREPARING',
    nextLabel: 'Tayyorlashni boshlash',
  },
  {
    id: 'COOKING',
    title: '🍳 Tayyorlanmoqda',
    statuses: ['ACCEPTED', 'PREPARING'],
    accent: 'border-t-amber-500',
    badge: 'bg-amber-50 text-amber-700',
    nextStatus: 'ON_THE_WAY',
    nextLabel: "Yo'lga chiqarish",
  },
  {
    id: 'ON_THE_WAY',
    title: "🛵 Yo'lda",
    statuses: ['ON_THE_WAY'],
    accent: 'border-t-purple-500',
    badge: 'bg-purple-50 text-purple-700',
    nextStatus: 'DELIVERED',
    nextLabel: 'Yetkazildi',
  },
  {
    id: 'DELIVERED',
    title: '✅ Yetkazildi',
    statuses: ['DELIVERED'],
    accent: 'border-t-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700',
    nextStatus: null,
    nextLabel: null,
  },
];

function formatTime(dateStr) {
  try {
    return new Intl.DateTimeFormat('uz-UZ', {
      timeZone: 'Asia/Tashkent',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(dateStr));
  } catch {
    return '';
  }
}

export default function LiveOrdersKanban({ onToast }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const knownNewIdsRef = useRef(new Set());
  const isFirstLoadRef = useRef(true);

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await adminApi.getOrders();
      const incoming = res.orders || [];

      const currentNewIds = new Set(
        incoming.filter((o) => o.status === 'NEW').map((o) => o.id)
      );

      if (!isFirstLoadRef.current && soundEnabled) {
        for (const id of currentNewIds) {
          if (!knownNewIdsRef.current.has(id)) {
            playNewOrderSound();
            onToast?.('🔔 Yangi buyurtma keldi!', 'info');
            break;
          }
        }
      }

      knownNewIdsRef.current = currentNewIds;
      isFirstLoadRef.current = false;
      setOrders(incoming);
    } catch (error) {
      if (!silent) onToast?.(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(false);
    const interval = setInterval(() => fetchOrders(true), 4000);
    return () => clearInterval(interval);
  }, [soundEnabled]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await adminApi.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      onToast?.(`Buyurtma ${res.order.orderNumber} yangilandi va mijozga xabar yuborildi`);
    } catch (error) {
      onToast?.(error.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Jonli Buyurtmalar</h2>
          <p className="text-xs text-slate-500">
            Har 4 soniyada avtomatik yangilanadi • To'lov turi: faqat Naqd
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition ${
              soundEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundEnabled ? 'Ovoz yoqilgan' : "Ovoz o'chirilgan"}
          </button>
          <button
            onClick={() => fetchOrders(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </button>
        </div>
      </div>

      {/* Kanban Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {KANBAN_COLUMNS.map((col) => {
          const colOrders = orders.filter((o) => col.statuses.includes(o.status));

          return (
            <div
              key={col.id}
              className={`bg-slate-100/70 rounded-2xl border border-slate-200/80 border-t-4 ${col.accent} p-3 space-y-3 min-h-[420px]`}
            >
              <div className="flex items-center justify-between px-1">
                <h3 className="font-semibold text-sm text-slate-800">{col.title}</h3>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${col.badge}`}>
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  Hozircha buyurtma yo'q
                </div>
              ) : (
                <div className="space-y-3">
                  {colOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900 text-sm">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                              order.fulfillmentType === 'PICKUP'
                                ? 'bg-purple-50 text-purple-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {order.fulfillmentType === 'PICKUP' ? '🏃 Borib olish' : '🛵 Kuryer'}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          {formatTime(order.createdAt)}
                        </span>
                      </div>

                      {order.fulfillmentType === 'PICKUP' && order.pickupTime && (
                        <div className="text-xs bg-purple-50/70 text-purple-800 px-2.5 py-1.5 rounded-lg font-medium">
                          🕒 Mijoz borish vaqti: <b>{order.pickupTime}</b>
                        </div>
                      )}

                      <div className="space-y-1 text-xs text-slate-600">
                        <a
                          href={`tel:${order.phone}`}
                          className="inline-flex items-center gap-1.5 font-medium text-slate-800 hover:text-orange-600"
                        >
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {order.phone}
                        </a>

                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <div className="leading-snug">
                            {order.addressText && <div>{order.addressText}</div>}
                            {order.latitude != null && order.longitude != null && (
                              <a
                                href={`https://maps.google.com/?q=${order.latitude},${order.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                              >
                                Xaritada ochish <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-2 space-y-1">
                        {Array.isArray(order.items) &&
                          order.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-xs text-slate-700"
                            >
                              <span>
                                {item.name} × {item.quantity}
                              </span>
                              <span className="font-medium text-slate-900">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                        <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-medium">
                          💵 Naqd
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {formatPrice(order.totalAmount)}
                        </span>
                      </div>

                      {col.nextStatus && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            disabled={updatingId === order.id}
                            onClick={() => handleStatusChange(order.id, col.nextStatus)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50 transition"
                          >
                            {col.nextLabel}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            title="Bekor qilish"
                            disabled={updatingId === order.id}
                            onClick={() => handleStatusChange(order.id, 'CANCELLED')}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
