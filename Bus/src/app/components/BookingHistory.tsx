import React, { useEffect, useState, useCallback } from "react";
import { 
  Calendar, 
  Clock, 
  CreditCard, 
  Tag, 
  ChevronRight, 
  Loader2, 
  CheckCircle2, 
  Timer,
  BusFront,
  XCircle,
  X
} from "lucide-react";
import { io } from "socket.io-client";
import { TicketPreview, BUS_FLEET } from "./TicketPreview"; // Siguraduhin ang tamang path

const socket = io("http://localhost:5000");

interface Booking {
  id: number;
  ref: string;
  from: string;
  to: string;
  date: string;
  time: string;
  seats: string; // "1A,1B" format from DB
  total: number;
  payment_method: string;
  status: "PAID" | "PENDING" | "CANCELLED" | "ARRIVED";
  created_at: string;
  bus_type?: string; // Optional field kung sine-save mo ang bus type
}

interface BookingHistoryProps {
  currentUser: any;
}

export const BookingHistory: React.FC<BookingHistoryProps> = ({ currentUser }) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Booking | null>(null);

  const fetchHistory = useCallback(async () => {
    const identifier = currentUser?.email || currentUser?.username;
    if (!identifier) return;
    
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:5000/api/bookings/history?email=${encodeURIComponent(identifier)}`);
      if (!response.ok) throw new Error("Failed to load archives.");
      const data = await response.json();
      setBookings(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchHistory();
    socket.on("statusUpdate", () => fetchHistory());
    socket.on("bookingDeleted", () => fetchHistory());
    return () => {
      socket.off("statusUpdate");
      socket.off("bookingDeleted");
    };
  }, [fetchHistory]);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "PAID": return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "PENDING": return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "CANCELLED": return "bg-red-500/10 text-red-500 border-red-500/20";
      default: return "bg-slate-500/10 text-slate-500 border-slate-500/20";
    }
  };

  // HELPER: Hanapin ang bus object base sa stored bus_type o i-default sa Standard
  const getActiveBus = (type?: string) => {
    return BUS_FLEET.find(b => b.type === type) || BUS_FLEET[1]; 
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="animate-spin text-yellow-500" size={40} />
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Syncing Archives...</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="space-y-6">
        {bookings.map((booking) => (
          <div 
            key={booking.id}
            className="group relative bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-6 transition-all hover:border-yellow-400/50 hover:shadow-2xl hover:shadow-yellow-400/5"
          >
            {/* Top Bar Summary */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-slate-950 dark:bg-white rounded-2xl text-yellow-400 dark:text-slate-950 font-black text-xs">
                  #{booking.ref}
                </div>
                <div className={`px-4 py-1.5 rounded-full border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 ${getStatusStyle(booking.status)}`}>
                  {booking.status === "PAID" && <CheckCircle2 size={12} />}
                  {booking.status === "PENDING" && <Timer size={12} />}
                  {booking.status === "CANCELLED" && <XCircle size={12} />}
                  {booking.status}
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Fare</p>
                <p className="text-xl font-black text-slate-900 dark:text-white leading-none">
                  ₱{Number(booking.total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* Main Info Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-slate-50/50 dark:bg-slate-950/40 rounded-[2rem] p-6 border border-slate-100 dark:border-slate-800/50 text-left">
              <div className="flex items-center gap-6">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-3 h-3 rounded-full border-2 border-yellow-400 bg-white" />
                  <div className="w-0.5 h-8 border-l-2 border-dashed border-slate-300 dark:border-slate-700" />
                  <div className="w-3 h-3 rounded-full bg-yellow-400" />
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Origin</p>
                    <p className="text-sm font-black uppercase dark:text-white truncate">{booking.from}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Destination</p>
                    <p className="text-sm font-black uppercase dark:text-white truncate">{booking.to}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-4 md:pt-0 md:pl-8">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Calendar size={14} className="text-yellow-500" />
                    <span className="text-[10px] font-black uppercase tracking-tight">{booking.date}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Clock size={14} className="text-yellow-500" />
                    <span className="text-[10px] font-black uppercase tracking-tight">{booking.time}</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Tag size={14} className="text-yellow-500" />
                    <span className="text-[10px] font-black uppercase tracking-tight">Seats: {booking.seats}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <CreditCard size={14} className="text-yellow-500" />
                    <span className="text-[10px] font-black uppercase tracking-tight truncate">{booking.payment_method}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button 
                onClick={() => setSelectedTicket(booking)}
                className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-yellow-500 transition-colors group-hover:translate-x-1"
              >
                View Ticket Details <ChevronRight size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* TICKET DETAILS MODAL */}
      {selectedTicket && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl overflow-y-auto">
          <div className="w-full max-w-lg my-auto relative animate-in zoom-in duration-300">
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedTicket(null)}
              className="absolute -top-12 right-0 p-2 text-white/50 hover:text-white transition-colors"
            >
              <X size={32} />
            </button>

            <TicketPreview
              // Data Mapping
              selectedSeats={selectedTicket.seats.split(',')} 
              pricePerSeat={selectedTicket.total / (selectedTicket.seats.split(',').length || 1) / (getActiveBus(selectedTicket.bus_type).baseMultiplier)}
              passengerInfo={{
                name: currentUser?.fullName || "Valued Passenger",
                from: selectedTicket.from,
                to: selectedTicket.to
              }}
              
              // Internal Props
              confirmed={true} 
              isSaving={false}
              travelDate={selectedTicket.date} 
              selectedTime={selectedTicket.time}
              paymentMethod={selectedTicket.payment_method} 
              activeBus={getActiveBus(selectedTicket.bus_type)}
              currentUser={currentUser}

              // Read-only Handlers
              onConfirm={() => {}} 
              onCancel={() => setSelectedTicket(null)}
              onDateChange={() => {}}
              onTimeChange={() => {}}
              onBusChange={() => {}}
            />
          </div>
        </div>
      )}

      {bookings.length === 0 && !loading && (
        <div className="text-center py-20 opacity-40">
          <BusFront size={60} className="mx-auto mb-4" />
          <p className="font-black uppercase tracking-widest text-xs">No trips archived yet.</p>
        </div>
      )}
    </div>
  );
};