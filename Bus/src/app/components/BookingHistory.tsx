import React, { useEffect, useState, useCallback } from "react";
import {
  Clock, Calendar, CreditCard, Inbox, RefreshCw, AlertCircle,
  Bus, QrCode, ShieldCheck, CheckCircle2, Zap, Timer, X, Download,
  MapPin, Ticket, ArrowRight
} from "lucide-react";

interface Booking {
  id: number;
  ref: string;
  from: string;
  to: string;
  seats: string;
  date: string;
  time: string;
  total: number;
  payment_method: string;
  status: "PAID" | "PENDING" | "CANCELLED" | "ARRIVED";
}

interface Props {
  currentUser: any;
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export const BookingHistory: React.FC<Props> = ({ currentUser }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchHistory = useCallback(async () => {
    if (!currentUser) { setLoading(false); return; }
    const identifier = currentUser.email || currentUser.username;
    setLoading(true);
    setError(false);
    try {
      const url = `http://localhost:5000/api/bookings/history?email=${encodeURIComponent(identifier)}`;
      const response = await fetch(url);
      if (response.ok) {
        setBookings(await response.json());
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const getSeatsArray = (seatsData: string): string[] => {
    try {
      if (typeof seatsData === "string" && seatsData.startsWith("[")) {
        const parsed = JSON.parse(seatsData);
        return Array.isArray(parsed) ? parsed : seatsData.split(",").map(s => s.trim());
      }
      return seatsData ? seatsData.split(",").map(s => s.trim()) : [];
    } catch {
      return seatsData ? seatsData.split(",").map(s => s.trim()) : [];
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-28 gap-5">
      <div className="relative">
        <div className="w-16 h-16 rounded-3xl bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center">
          <Bus size={28} className="text-yellow-500" />
        </div>
        <RefreshCw size={16} className="animate-spin text-yellow-500 absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-[2px]" />
      </div>
      <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Loading your journeys...</p>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center py-24 text-center px-6 gap-4">
      <div className="w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
        <AlertCircle size={28} className="text-red-500" />
      </div>
      <div>
        <h3 className="text-base font-black uppercase tracking-tight mb-1">Connection Failed</h3>
        <p className="text-xs text-slate-400">Is your server running on port 5000?</p>
      </div>
      <button onClick={fetchHistory} className="mt-2 px-6 py-3 bg-yellow-400 text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-yellow-300 active:scale-95 transition-all shadow-lg shadow-yellow-400/20">
        Retry
      </button>
    </div>
  );

  if (bookings.length === 0) return (
    <div className="flex flex-col items-center justify-center py-28 text-center px-6 gap-5">
      <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-[2rem] flex items-center justify-center border border-slate-100 dark:border-slate-800 shadow-inner">
        <Ticket size={36} className="text-slate-200 dark:text-slate-700" />
      </div>
      <div>
        <h3 className="text-lg font-black uppercase tracking-tight mb-1 text-slate-400">No Journeys Yet</h3>
        <p className="text-xs text-slate-400 max-w-[200px]">Book your first trip to see it here.</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 p-2 pb-12">
      {bookings.map(booking => (
        <BookingCard
          key={booking.id}
          booking={booking}
          getSeatsArray={getSeatsArray}
          currentUser={currentUser}
        />
      ))}
    </div>
  );
};

// ─── BOOKING CARD ─────────────────────────────────────────────────────────────
function BookingCard({ booking, getSeatsArray, currentUser }: {
  booking: Booking;
  getSeatsArray: (s: string) => string[];
  currentUser: any;
}) {
  const [showTicket, setShowTicket] = useState(false);
  const seats = getSeatsArray(booking.seats);

  const statusConfig = {
    PAID:      { dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", badge: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" },
    ARRIVED:   { dot: "bg-blue-500", text: "text-blue-600 dark:text-blue-400", badge: "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400" },
    CANCELLED: { dot: "bg-red-500", text: "text-red-600 dark:text-red-400", badge: "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400" },
    PENDING:   { dot: "bg-yellow-500", text: "text-yellow-600 dark:text-yellow-400", badge: "bg-yellow-500/10 border-yellow-500/20 text-yellow-600 dark:text-yellow-400" },
  };
  const sc = statusConfig[booking.status] ?? statusConfig.PENDING;

  return (
    <>
      <div className="group bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2rem] overflow-hidden hover:shadow-xl hover:shadow-slate-200/60 dark:hover:shadow-none hover:border-yellow-400/40 dark:hover:border-yellow-500/20 transition-all duration-300">

        {/* Card top accent strip */}
        <div className="h-1 w-full bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="p-6">
          {/* Header row */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-yellow-400 flex items-center justify-center shadow-sm shadow-yellow-400/30">
                <Bus size={15} className="text-slate-900" />
              </div>
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">#{booking.ref}</span>
            </div>
            <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl border ${sc.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} animate-pulse`} />
              {booking.status}
            </div>
          </div>

          {/* Route */}
          <div className="flex items-center gap-3 mb-5 py-4 px-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/60">
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-0.5 flex items-center gap-1">
                <MapPin size={9} /> FROM
              </p>
              <p className="text-sm font-black uppercase tracking-tight text-slate-800 dark:text-white truncate">{booking.from}</p>
            </div>
            <div className="flex flex-col items-center gap-1 flex-shrink-0">
              <div className="w-6 h-6 rounded-full bg-yellow-400 flex items-center justify-center shadow-sm shadow-yellow-400/40">
                <ArrowRight size={11} className="text-slate-900" />
              </div>
            </div>
            <div className="flex-1 min-w-0 text-right">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-0.5 flex items-center justify-end gap-1">
                TO <MapPin size={9} />
              </p>
              <p className="text-sm font-black uppercase tracking-tight text-slate-800 dark:text-white truncate">{booking.to}</p>
            </div>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="space-y-0.5">
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em]">Date</p>
              <div className="flex items-center gap-1.5">
                <Calendar size={11} className="text-yellow-500 flex-shrink-0" />
                <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">{booking.date}</span>
              </div>
            </div>
            <div className="space-y-0.5">
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em]">Time</p>
              <div className="flex items-center gap-1.5">
                <Clock size={11} className="text-yellow-500 flex-shrink-0" />
                <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">{booking.time}</span>
              </div>
            </div>
            <div className="space-y-0.5">
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em]">Seats</p>
              <div className="flex items-center gap-1 flex-wrap">
                {seats.slice(0, 4).map(s => (
                  <span key={s} className="text-[9px] font-black bg-slate-900 dark:bg-slate-700 text-white px-2 py-0.5 rounded-md">{s}</span>
                ))}
                {seats.length > 4 && <span className="text-[9px] font-black text-slate-400">+{seats.length - 4}</span>}
              </div>
            </div>
            <div className="space-y-0.5">
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em]">Total</p>
              <p className="text-base font-black text-yellow-500 leading-none">₱{Number(booking.total).toLocaleString()}</p>
              <p className="text-[8px] font-bold text-slate-400 uppercase flex items-center gap-1">
                <CreditCard size={8} /> {booking.payment_method}
              </p>
            </div>
          </div>

          {/* CTA Button */}
          <button
            onClick={() => setShowTicket(true)}
            className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-yellow-400 text-white dark:text-slate-900 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-yellow-400 hover:text-slate-900 dark:hover:bg-yellow-300 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-slate-900/10 dark:shadow-yellow-400/20"
          >
            <Ticket size={14} />
            View E-Ticket
          </button>
        </div>
      </div>

      {showTicket && (
        <TicketModal
          booking={booking}
          seats={seats}
          currentUser={currentUser}
          onClose={() => setShowTicket(false)}
        />
      )}
    </>
  );
}

// ─── TICKET MODAL ─────────────────────────────────────────────────────────────
function TicketModal({ booking, seats, currentUser, onClose }: {
  booking: Booking;
  seats: string[];
  currentUser: any;
  onClose: () => void;
}) {
  const passengerName = currentUser?.fullName || currentUser?.username || "PASSENGER";

  const getStatus = () => {
    if (booking.status === "PAID")      return { label: "PAID & VERIFIED",  color: "bg-emerald-500", textColor: "text-emerald-500", icon: <ShieldCheck size={13} /> };
    if (booking.status === "ARRIVED")   return { label: "TRIP COMPLETED",   color: "bg-blue-500",    textColor: "text-blue-500",    icon: <CheckCircle2 size={13} /> };
    if (booking.status === "CANCELLED") return { label: "CANCELLED",         color: "bg-red-500",     textColor: "text-red-500",     icon: <AlertCircle size={13} /> };
    if (booking.payment_method === "Cash") return { label: "PENDING PAYMENT", color: "bg-amber-500", textColor: "text-amber-500",   icon: <Timer size={13} /> };
    return { label: "PAYMENT PENDING", color: "bg-amber-500", textColor: "text-amber-500", icon: <Zap size={13} /> };
  };

  const status = getStatus();
  const isPaid = booking.status === "PAID" || booking.status === "ARRIVED";

  const handleDownload = () => {
    const el = document.getElementById(`ticket-print-${booking.ref}`);
    if (!el) return;
    import("html2canvas")
      .then(({ default: html2canvas }) => {
        html2canvas(el, { scale: 3, useCORS: true, backgroundColor: "#ffffff" }).then(canvas => {
          const a = document.createElement("a");
          a.download = `bumblebus-${booking.ref}.png`;
          a.href = canvas.toDataURL("image/png");
          a.click();
        });
      })
      .catch(() => alert("Run: npm install html2canvas"));
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", h);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", h); };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full max-w-sm animate-in zoom-in-90 slide-in-from-bottom-6 duration-300">

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-20 w-9 h-9 bg-white dark:bg-slate-800 rounded-full shadow-xl flex items-center justify-center border border-slate-200 dark:border-slate-700 hover:scale-110 hover:rotate-90 transition-all duration-200"
        >
          <X size={16} className="text-slate-600 dark:text-slate-300" />
        </button>

        {/* Ticket wrapper */}
        <div id={`ticket-print-${booking.ref}`} className="bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-black/30">

          {/* ── Top section: brand + status ── */}
          <div className="bg-slate-900 dark:bg-slate-950 px-7 pt-7 pb-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-yellow-400 flex items-center justify-center shadow-lg shadow-yellow-400/40">
                  <Bus size={18} className="text-slate-900" />
                </div>
                <div>
                  <p className="text-white font-black text-base uppercase tracking-tighter leading-none">Bumble Bus</p>
                  <p className="text-slate-500 text-[9px] font-bold uppercase tracking-[0.2em]">E-Ticket</p>
                </div>
              </div>
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] font-black tracking-widest uppercase border ${
                isPaid ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : booking.status === "CANCELLED" ? "bg-red-500/10 border-red-500/20 text-red-400"
                : "bg-amber-500/10 border-amber-500/20 text-amber-400"
              }`}>
                {status.icon}
                {status.label}
              </div>
            </div>

            {/* Route hero */}
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">FROM</p>
                <p className="text-xl font-black text-white uppercase tracking-tight leading-none truncate">{booking.from}</p>
              </div>
              <div className="flex flex-col items-center gap-1 px-2">
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                <div className="w-[1px] h-5 bg-gradient-to-b from-yellow-400 to-slate-600" />
                <div className="w-5 h-5 rounded-full bg-yellow-400 flex items-center justify-center flex-shrink-0">
                  <ArrowRight size={10} className="text-slate-900" />
                </div>
                <div className="w-[1px] h-5 bg-gradient-to-b from-slate-600 to-yellow-400" />
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
              </div>
              <div className="flex-1 min-w-0 text-right">
                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">TO</p>
                <p className="text-xl font-black text-white uppercase tracking-tight leading-none truncate">{booking.to}</p>
              </div>
            </div>
          </div>

          {/* ── Perforation ── */}
          <div className="relative flex items-center">
            <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 -ml-3 flex-shrink-0 shadow-inner" />
            <div className="flex-1 border-t-2 border-dashed border-slate-200 dark:border-slate-700 mx-1" />
            <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 -mr-3 flex-shrink-0 shadow-inner" />
          </div>

          {/* ── Body ── */}
          <div className="px-7 pt-5 pb-7">

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 mb-6">
              <div>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1 flex items-center gap-1"><Calendar size={9}/> Date</p>
                <p className="text-xs font-black text-slate-800 dark:text-white">{booking.date}</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1 flex items-center gap-1"><Clock size={9}/> Departure</p>
                <p className="text-xs font-black text-slate-800 dark:text-white">{booking.time}</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Booking Ref</p>
                <p className="text-xs font-black text-yellow-500 uppercase">#{booking.ref}</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1 flex items-center gap-1"><CreditCard size={9}/> Payment</p>
                <p className="text-xs font-black text-slate-800 dark:text-white">{booking.payment_method}</p>
              </div>
            </div>

            {/* Seats + Total */}
            <div className="flex items-end justify-between py-4 border-t border-b border-dashed border-slate-200 dark:border-slate-700 mb-5">
              <div>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Seats</p>
                <div className="flex gap-1.5 flex-wrap max-w-[140px]">
                  {seats.map(s => (
                    <span key={s} className="text-[10px] font-black bg-slate-900 dark:bg-slate-700 text-white px-2.5 py-1 rounded-lg">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Total</p>
                <p className="text-2xl font-black text-slate-900 dark:text-yellow-400 tracking-tighter leading-none">
                  ₱{Number(booking.total).toLocaleString()}
                </p>
              </div>
            </div>

            {/* QR + footer */}
            <div className="flex items-center justify-between">
              <div className="text-[8px] text-slate-300 dark:text-slate-600 font-bold uppercase leading-relaxed">
                <p>Bumble Bus Lines Inc.</p>
                <p>Valid for travel on stated date</p>
                <p>Non-transferable</p>
              </div>
              {isPaid ? (
                <div className="relative">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-2xl border-2 border-slate-100 dark:border-slate-700 shadow-lg">
                    <QrCode size={52} className="text-slate-900 dark:text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-sm">
                    <ShieldCheck size={10} className="text-white" />
                  </div>
                </div>
              ) : (
                <div className="w-[60px] h-[60px] bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center opacity-30">
                  <QrCode size={28} />
                </div>
              )}
            </div>
          </div>

          {/* ── Download Button ── */}
          <div className="px-7 pb-6 pt-0">
            <button
              onClick={handleDownload}
              className="w-full py-4 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-black text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2.5 shadow-lg shadow-yellow-400/30 active:scale-[0.98] transition-all duration-200"
            >
              <Download size={16} />
              Download E-Ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}