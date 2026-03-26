import React, { useState, useEffect } from "react";
import { Bus, Clock, Ticket, Download, QrCode, ShieldCheck, Loader2, CheckCircle2, Zap, UserCheck, Timer, ChevronRight, ChevronLeft, AlertCircle } from "lucide-react";
import { PassengerInfo } from "./PassengerForm";
import { LOCATIONS } from "../constants/locations";

export const BUS_FLEET = [
  { id: "BMB-LUX-001", type: "Luxury", speed: 65, startTime: "08:45 AM", capacity: 25, baseMultiplier: 1.5 },
  { id: "BMB-STD-102", type: "Standard", speed: 55, startTime: "10:30 AM", capacity: 45, baseMultiplier: 1.0 },
  { id: "BMB-ECO-203", type: "Economy", speed: 45, startTime: "01:45 PM", capacity: 60, baseMultiplier: 0.8 },
  { id: "BMB-LUX-004", type: "Luxury", speed: 65, startTime: "09:00 PM", capacity: 25, baseMultiplier: 1.5 },
];

interface TicketPreviewProps {
  selectedSeats: string[];
  pricePerSeat: number;
  passengerInfo: PassengerInfo;
  confirmed: boolean;
  isSaving: boolean;
  onConfirm: () => void;
  onDownload: () => void;
  bookingRef: string;
  travelDate: string;
  departureTime: string; 
  currentUser?: any;
  activeBus: typeof BUS_FLEET[0];
  onBusChange: (bus: typeof BUS_FLEET[0]) => void;
  paymentMethod: "GCash" | "PayMaya" | "Card" | "Cash";
  statusOverride?: string | null; // <--- Idinagdag para sa Socket.io support
}

export function TicketPreview({
  selectedSeats, pricePerSeat, passengerInfo, confirmed,
  isSaving, onConfirm, onDownload, bookingRef, travelDate, 
  currentUser, activeBus, onBusChange, paymentMethod, statusOverride
}: TicketPreviewProps) {
  
  const [timeLeft, setTimeLeft] = useState("");
  const activeUser = passengerInfo.name || currentUser?.fullName || currentUser?.username || "GUEST PASSENGER";
  const fromLocObj = LOCATIONS.find(l => l.name === passengerInfo.from);
  const toLocObj = LOCATIONS.find(l => l.name === passengerInfo.to);
  const travelDistance = (fromLocObj && toLocObj) ? Math.abs(toLocObj.km - fromLocObj.km) : 0;

  // Real-time Status Logic
  const getTicketStatus = () => {
    // 1. Kung may update mula sa Socket.io (Admin action)
    if (statusOverride) {
      if (statusOverride === "PAID") return { label: "PAID & VERIFIED", color: "bg-emerald-600", icon: <ShieldCheck size={12}/> };
      if (statusOverride === "CANCELLED") return { label: "CANCELLED", color: "bg-red-600", icon: <AlertCircle size={12}/> };
      return { label: statusOverride, color: "bg-indigo-600", icon: <Zap size={12}/> };
    }

    // 2. Default logic base sa confirmation at payment method
    if (confirmed) {
      if (paymentMethod === "Cash") {
        return { label: "PENDING PAYMENT", color: "bg-amber-500", icon: <Timer size={12}/> };
      }
      return { label: "PAID ONLINE", color: "bg-emerald-600", icon: <CheckCircle2 size={12}/> };
    }

    // 3. Pre-booking status
    if (timeLeft === "DEPARTED") return { label: "TRIP CLOSED", color: "bg-slate-600", icon: <Clock size={12}/> };
    return { label: "OPEN FOR BOOKING", color: "bg-indigo-600", icon: <Zap size={12}/> };
  };

  const status = getTicketStatus();

  const handleNextBus = () => {
    const currentIndex = BUS_FLEET.findIndex(b => b.id === activeBus.id);
    if (currentIndex < BUS_FLEET.length - 1) onBusChange(BUS_FLEET[currentIndex + 1]);
  };

  const handlePrevBus = () => {
    const currentIndex = BUS_FLEET.findIndex(b => b.id === activeBus.id);
    if (currentIndex > 0) onBusChange(BUS_FLEET[currentIndex - 1]);
  };

  const getDepartureDateObj = () => {
    try {
      const dateParts = travelDate.split(/[-/]/);
      let [m, d, y] = [dateParts[0], dateParts[1], dateParts[2]].map(Number);
      const timeMatch = activeBus.startTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!timeMatch) return null;
      let h = parseInt(timeMatch[1]);
      if (timeMatch[3].toUpperCase() === 'PM' && h < 12) h += 12;
      if (timeMatch[3].toUpperCase() === 'AM' && h === 12) h = 0;
      return new Date(y, m - 1, d, h, parseInt(timeMatch[2]));
    } catch { return null; }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const departure = getDepartureDateObj();
      if (!departure) return;
      const now = new Date();
      const diff = departure.getTime() - now.getTime();
      if (diff < 0) { setTimeLeft("DEPARTED"); } 
      else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setTimeLeft(`${hours}h ${mins}m left`);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeBus, travelDate]);

  const arrival = (() => {
    const departure = getDepartureDateObj();
    if (!departure || travelDistance === 0) return null;
    const travelMins = Math.round((travelDistance / activeBus.speed) * 60) + 20; 
    const arrivalDate = new Date(departure.getTime() + travelMins * 60000);
    return {
      date: arrivalDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }),
      time: arrivalDate.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hour12: true })
    };
  })();

  const grandTotal = (selectedSeats.length * pricePerSeat);

  return (
    <div className="relative w-full max-w-lg flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-700">
      {!confirmed && (
        <div className="w-full mb-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-5 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Bus Unit</span>
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-full">
                  <Timer size={12}/> {timeLeft}
              </div>
          </div>
          <div className="flex items-center justify-between gap-4">
            <button onClick={handlePrevBus} disabled={BUS_FLEET.findIndex(b => b.id === activeBus.id) === 0} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl disabled:opacity-20 hover:scale-110 transition-transform">
              <ChevronLeft size={20}/>
            </button>
            <div className="flex-1 text-center">
              <p className="text-2xl font-black text-slate-900 dark:text-white">{activeBus.startTime}</p>
              <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-tighter">UNIT: {activeBus.id}</p>
              <p className="text-[9px] font-bold text-slate-400 uppercase">{activeBus.type} CLASS</p>
            </div>
            <button onClick={handleNextBus} disabled={BUS_FLEET.findIndex(b => b.id === activeBus.id) === BUS_FLEET.length - 1} className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl disabled:opacity-20 hover:scale-110 transition-transform">
              <ChevronRight size={20}/>
            </button>
          </div>
        </div>
      )}

      <div id="ticket-preview" className={`relative w-full bg-white dark:bg-slate-900 shadow-2xl rounded-[3rem] border-2 transition-all duration-500 overflow-hidden ${confirmed ? 'border-green-500/30' : 'border-slate-100 dark:border-slate-800'}`}>
        
        <div className={`${status.color} px-8 py-3.5 flex items-center justify-center gap-2 text-white shadow-lg transition-colors duration-500`}>
            {status.icon}
            <span className="text-[10px] font-black tracking-[0.3em] uppercase">{status.label}</span>
        </div>

        <div className="p-8 relative">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black italic tracking-tighter uppercase text-slate-900 dark:text-white leading-none">Bumble Bus</h2>
            <div className="inline-flex items-center gap-2 mt-3 px-4 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 rounded-full border border-indigo-100/50">
               <UserCheck size={12} className="text-indigo-600"/>
               <span className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300">
                 PASSENGER: {activeUser}
               </span>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 relative">
            <div className="flex justify-between items-center text-sm font-black uppercase text-slate-700 dark:text-slate-300">
              <span className="flex-1">{fromLocObj?.name || "SOURCE"}</span>
              <div className="px-6 flex flex-col items-center opacity-40">
                  <div className="w-16 h-[2px] bg-dashed bg-slate-400 mb-1" />
                  <span className="text-[8px] font-bold">{travelDistance} KM</span>
              </div>
              <span className="flex-1 text-right">{toLocObj?.name || "DESTINATION"}</span>
            </div>

            <div className="grid grid-cols-2 gap-6 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-1.5">
                  <p className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><Clock size={12}/> Departure</p>
                  <p className="text-xs font-black uppercase">{travelDate} <br/><span className="text-indigo-600 text-sm">@ {activeBus.startTime}</span></p>
                </div>
                <div className="space-y-1.5 text-right">
                  <p className="text-[9px] font-bold text-slate-400 uppercase flex items-center justify-end gap-1.5">Arrival Est. <CheckCircle2 size={12}/></p>
                  <p className="text-xs font-black uppercase">{arrival?.date} <br/><span className="text-emerald-600 text-sm">@ {arrival?.time}</span></p>
                </div>
            </div>
          </div>

          <div className="mt-8 flex justify-between items-center py-6 border-y border-slate-100 dark:border-slate-800 relative">
             <div>
               <p className="text-[9px] font-bold text-slate-400 uppercase mb-2">Reserved Seats</p>
               <div className="flex gap-1.5 flex-wrap max-w-[140px]">
                 {selectedSeats.map(s => <span key={s} className="text-[10px] font-black bg-slate-900 dark:bg-indigo-600 text-white px-2.5 py-1 rounded-lg shadow-sm"> {s} </span>)}
               </div>
             </div>

             <div className="text-right relative">
               <p className="text-[9px] font-bold text-slate-400 uppercase mb-1">Total Fee ({paymentMethod})</p>
               <p className="text-3xl font-black text-slate-900 dark:text-yellow-400 tracking-tighter leading-none">₱{grandTotal.toLocaleString()}</p>
               
               {confirmed && (
                 <div className="absolute -top-8 right-0 pointer-events-none select-none animate-in zoom-in-50 duration-500">
                    <div className={`transform -rotate-12 border-2 px-3 py-1 rounded-lg ${status.label.includes('PAID') ? "border-emerald-500 text-emerald-500" : "border-amber-500 text-amber-500"} bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm shadow-sm`}>
                        <p className="text-[10px] font-black uppercase tracking-tighter text-center leading-tight">
                          {status.label.replace(' ', '\n')}
                        </p>
                    </div>
                 </div>
               )}
             </div>
          </div>

          <div className="mt-10 flex justify-between items-end">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                 <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Confirmed Bus Unit</p>
                 <div className="flex items-center gap-2">
                    <Bus size={14} className="text-indigo-600" />
                    <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest">{activeBus.id}</p>
                 </div>
              </div>
              {confirmed ? (
                <div className="group relative p-2 bg-white rounded-2xl border-2 border-slate-100 shadow-xl transition-transform hover:scale-105">
                  <QrCode size={60} className="text-slate-900" />
                  <div className="absolute -top-2 -right-2 bg-emerald-500 text-white p-1 rounded-full border-2 border-white"><ShieldCheck size={10}/></div>
                </div>
              ) : (
                <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center opacity-30"><Ticket size={32}/></div>
              )}
          </div>
        </div>

        <div className="px-8 pb-10 pt-4 no-print bg-slate-50/50 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800">
          {!confirmed ? (
            <button
              onClick={onConfirm}
              disabled={isSaving || selectedSeats.length === 0 || timeLeft === "DEPARTED"}
              className={`w-full py-5 rounded-[1.5rem] font-black text-[12px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 shadow-2xl ${timeLeft === "DEPARTED" ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 dark:bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'}`}
            >
              {isSaving ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
              {timeLeft === "DEPARTED" ? "TRIP EXPIRED" : "FINALIZE RESERVATION"}
            </button>
          ) : (
            <div className="space-y-3">
               <button onClick={onDownload} className="w-full py-5 rounded-[1.5rem] font-black text-[12px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 bg-emerald-600 text-white shadow-xl hover:bg-emerald-700 transition-all active:scale-95">
                 <Download size={20} /> DOWNLOAD E-TICKET
               </button>
               <p className="text-center text-[9px] font-bold text-slate-400 italic uppercase">Bus: {activeBus.id} • Ref: {bookingRef}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}