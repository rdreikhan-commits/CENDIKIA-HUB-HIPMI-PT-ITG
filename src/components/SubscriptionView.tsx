import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  QrCode,
  Receipt,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/starterData';
import {
  PaymentMethod,
  SubscriptionInvoice,
  SubscriptionPlan,
  UserSubscription,
} from '../types/lms';

interface SubscriptionViewProps {
  subscription: UserSubscription | null;
  invoices: SubscriptionInvoice[];
  userLoggedIn: boolean;
  onRequireAuth: () => void;
  onCheckout: (plan: SubscriptionPlan, paymentMethod: PaymentMethod) => Promise<void>;
  onOpenStudio: () => void;
}

const formatRupiah = (amount: number) => {
  if (amount === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const SubscriptionView: React.FC<SubscriptionViewProps> = ({
  subscription,
  invoices,
  userLoggedIn,
  onRequireAuth,
  onCheckout,
  onOpenStudio,
}) => {
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [accountHolder, setAccountHolder] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleOpenCheckout = (plan: SubscriptionPlan) => {
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    setPaymentMethod(plan.priceMonthly === 0 ? 'free' : 'qris');
    setCheckoutPlan(plan);
  };

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setProcessing(true);
    await onCheckout(checkoutPlan, checkoutPlan.priceMonthly === 0 ? 'free' : paymentMethod);
    setProcessing(false);
    setCheckoutPlan(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Langganan Bulanan Instruktur</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pilih paket bulanan untuk membuka Studio Instruktur, mengunggah materi kursus, dan mengakses analitik pengajaran.
          </p>
        </div>

        {subscription?.status === 'active' && (
          <button
            onClick={onOpenStudio}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Buka Studio Instruktur
          </button>
        )}
      </div>

      {/* Active Plan Banner */}
      {subscription?.status === 'active' && (
        <div className="bg-white border border-emerald-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Paket Aktif: {subscription.planName}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                Kuota hingga {subscription.maxCourses} kursus · Berlaku hingga{' '}
                {new Date(subscription.expiresAt).toLocaleDateString('id-ID', {
                  dateStyle: 'long',
                })}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-medium text-emerald-700">
            Status: Aktif
          </span>
        </div>
      )}

      {/* Tier Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent =
            subscription?.status === 'active' && subscription.planId === plan.id;
          const isRecommended = plan.id === 'pro';
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-xl p-6 flex flex-col justify-between gap-6 border ${
                isRecommended ? 'border-blue-600' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                  {isRecommended && (
                    <span className="text-xs font-semibold text-blue-600">
                      Paling Populer
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">{plan.targetAudience}</p>

                <div className="mt-5 pb-5 border-b border-slate-100">
                  <span className="text-3xl font-bold text-slate-900 tabular-nums">
                    {formatRupiah(plan.priceMonthly)}
                  </span>
                  {plan.priceMonthly > 0 && (
                    <span className="text-xs text-slate-500"> / bulan</span>
                  )}
                </div>

                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Batas Kursus</dt>
                    <dd className="font-medium text-slate-900 tabular-nums">
                      {plan.maxCourses >= 999 ? 'Tanpa batas' : `${plan.maxCourses} kursus`}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Kapasitas Siswa</dt>
                    <dd className="font-medium text-slate-900">{plan.maxStudentsLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Analitik</dt>
                    <dd className="font-medium text-slate-900 text-right">{plan.analyticsLevel}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Integrasi API</dt>
                    <dd className="font-medium text-slate-900 text-right">{plan.apiAccessLabel}</dd>
                  </div>
                </dl>

                <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleOpenCheckout(plan)}
                disabled={isCurrent}
                className={`w-full rounded-lg py-2.5 text-sm font-medium transition-colors ${
                  isCurrent
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                    : isRecommended
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent
                  ? 'Paket Sedang Aktif'
                  : plan.priceMonthly === 0
                    ? 'Aktifkan Paket Gratis'
                    : 'Pilih & Simulasi Checkout'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Invoice History */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Receipt className="w-4 h-4 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">Riwayat Faktur Langganan</h2>
        </div>

        {invoices.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            Belum ada riwayat transaksi langganan. Pilih salah satu paket di atas untuk memulai.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">No. Faktur</th>
                  <th className="py-2.5 pr-4 font-medium">Paket</th>
                  <th className="py-2.5 pr-4 font-medium">Metode</th>
                  <th className="py-2.5 pr-4 font-medium">Tanggal</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Nominal</th>
                  <th className="py-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 pr-4 font-mono text-slate-900">{inv.invoiceNumber}</td>
                    <td className="py-3 pr-4 text-slate-800">{inv.planName}</td>
                    <td className="py-3 pr-4 text-slate-600">{inv.paymentMethod}</td>
                    <td className="py-3 pr-4 text-slate-500 tabular-nums">
                      {new Date(inv.createdAtIso).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-3 pr-4 font-mono text-right text-slate-900 tabular-nums">
                      {formatRupiah(inv.amount)}
                    </td>
                    <td className="py-3 text-right font-medium text-emerald-700">Lunas</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interactive Checkout Simulation Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Simulasi Checkout Langganan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Konfirmasi paket bulanan untuk mengaktifkan akses instruktur.
                </p>
              </div>
              <button
                onClick={() => setCheckoutPlan(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleConfirmCheckout(e)} className="space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Paket {checkoutPlan.name}
                  </p>
                  <p className="text-xs text-slate-500">Siklus tagihan bulanan (30 hari)</p>
                </div>
                <p className="text-base font-bold font-mono text-blue-700 tabular-nums">
                  {formatRupiah(checkoutPlan.priceMonthly)}
                </p>
              </div>

              {checkoutPlan.priceMonthly > 0 && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-2">
                      Pilih Metode Pembayaran (Simulasi)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'qris', label: 'QRIS Instan', icon: QrCode },
                        { id: 'va_bca', label: 'Virtual Account', icon: ShieldCheck },
                        { id: 'card', label: 'Kartu Kredit', icon: CreditCard },
                        { id: 'ewallet', label: 'E-Wallet', icon: Wallet },
                      ].map((m) => {
                        const Icon = m.icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                            className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs font-medium transition-colors ${
                              paymentMethod === m.id
                                ? 'border-blue-600 bg-blue-50 text-blue-800'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Pemilik Akun / Tagihan
                    </label>
                    <input
                      type="text"
                      required
                      value={accountHolder}
                      onChange={(e) => setAccountHolder(e.target.value)}
                      placeholder="Nama sesuai faktur"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {processing ? 'Memproses Pembayaran...' : 'Konfirmasi & Aktifkan Paket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
