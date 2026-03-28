import React, { useMemo, useEffect, useState, useCallback } from "react";
import { X, User, CircleDot, Armchair, ChevronUp, Loader2, Bus, Check, AlertCircle, Sparkles } from "lucide-react";
import { io } from "socket.io-client";

export type SeatStatus = "empty" | "selected" | "taken" | "confirmed";

export interface Seat {
  id: string;
  row: number;
  col: "A" | "B" | "C" | "D";
  status: SeatStatus;
}

interface SeatMapProps {
  seats: Seat[];
  onSeatClick: (seatId: string) => void;
  onCheckout?: () => void;
  activeBusId: string; 
  capacity: number;
  selectedDate: string;
  selectedTime: string;
}

function SeatButton({ seat, onClick }: { seat: Seat; onClick: () => void }) {
  const isTaken = seat.status === "taken";
  const isSelected = seat.status === "selected";
  const isConfirmed = seat.status === "confirmed";
  const isDisabled = isTaken || isConfirmed;

  const getStyles = () => {
    if (isSelected) return "bg-green-500 border-green-600 text-white shadow-[0_0_15px_rgba(34,197,94,0.4)] animate-pulse";
    if (isConfirmed) return "bg-red-500 border-red-800 text-white shadow-md";
    if (isTaken) return "bg-slate-700 border-slate-900 text-slate-400 opacity-60";
    return "bg-white dark:bg-slate-800 border-slate-300 dark:border-white/20 text-slate-600 dark:text-slate-300 shadow-sm";
  };

  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={`relative w-14 h-16 rounded-[14px] border-2 border-b-[6px] flex flex-col items-center justify-center transition-all duration-200 font-black 
        ${getStyles()} 
        ${isDisabled ? "cursor-not-allowed" : "cursor-pointer hover:scale-110 active:scale-95 active:border-b-[2px] active:translate-y-[2px]"}`}
    >
      {isTaken ? (
        <X size={18} strokeWidth={4} />
      ) : isConfirmed ? (
        <Check size={18} strokeWidth={4} />
      ) : (
        <span className="text-sm">{seat.row}{seat.col}</span>
      )}
      <div className={`absolute bottom-2 w-6 h-[2px] rounded-full opacity-20 ${isSelected ? 'bg-white' : 'bg-slate-400'}`}></div>
    </button>
  );
}

export function SeatMap({ seats, onSeatClick, onCheckout, activeBusId, capacity, selectedDate, selectedTime }: SeatMapProps) {
  const [dbTakenSeats, setDbTakenSeats] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const isDeparted = useMemo(() => {
    if (!selectedDate || !selectedTime) return false;
    const [y, m, d] = selectedDate.split('-').map(Number);
    const timeMatch = selectedTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!timeMatch) return false;

    let h = parseInt(timeMatch[1]);
    if (timeMatch[3].toUpperCase() === 'PM' && h < 12) h += 12;
    if (timeMatch[3].toUpperCase() === 'AM' && h === 12) h = 0;

    const departure = new Date(y, m - 1, d, h, parseInt(timeMatch[2]));
    return departure < new Date();
  }, [selectedDate, selectedTime]);

  const isSelectionLocked = !activeBusId || !selectedDate || !selectedTime || isDeparted;

  // --- HELPER: TOAST NOTIFICATION ---
  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // --- FETCH LOGIC WITH DIFF CHECKING ---
  const fetchTakenSeats = useCallback(async (isSilent = false) => {
    if (!activeBusId || !selectedDate || isDeparted) {
      setDbTakenSeats([]);
      return;
    }
    if (!isSilent) setIsLoading(true);

    try {
      const response = await fetch(`http://localhost:5000/api/bookings/taken?busId=${activeBusId}&date=${selectedDate}`);
      const newData: string[] = await response.json();

      // 1. Check for newly Available Seats (Vacancy Alert)
      if (dbTakenSeats.length > 0 && newData.length < dbTakenSeats.length) {
        const freed = dbTakenSeats.filter(s => !newData.includes(s));
        if (freed.length > 0) showToast(`Seat ${freed.join(", ")} is now available!`);
      }

      // 2. Auto-Deselect Logic (Conflict Alert)
      const currentlySelected = seats.filter(s => s.status === "selected").map(s => `${s.row}${s.col}`);
      const newlyTakenByOthers = newData.filter(s => currentlySelected.includes(s));

      if (newlyTakenByOthers.length > 0) {
        newlyTakenByOthers.forEach(seatLabel => {
          const seatObj = seats.find(s => `${s.row}${s.col}` === seatLabel);
          if (seatObj) onSeatClick(seatObj.id); // Trigger deselect sa parent
        });
        showToast("Some of your selected seats were just taken.");
      }

      setDbTakenSeats(newData); 
    } catch (error) {
      console.error("❌ Sync Error:", error);
    } finally {
      setIsLoading(false);
    }
  }, [activeBusId, selectedDate, isDeparted, dbTakenSeats, seats, onSeatClick]);

  useEffect(() => {
    fetchTakenSeats();
  }, [activeBusId, selectedDate]);

  // --- SOCKET.IO REAL-TIME ---
  useEffect(() => {
    const socket = io("http://localhost:5000");
    
    socket.on('statusUpdate', () => fetchTakenSeats(true));
    socket.on('bookingDeleted', () => fetchTakenSeats(true));

    return () => { socket.disconnect(); };
  }, [fetchTakenSeats]);

  const syncedSeats = useMemo(() => {
    return seats.map(seat => {
      const seatLabel = `${seat.row}${seat.col}`;
      if (dbTakenSeats.includes(seatLabel)) {
        return { ...seat, status: "taken" as SeatStatus };
      }
      return seat;
    });
  }, [seats, dbTakenSeats]);

  const filteredSeats = useMemo(() => {
    const maxRows = Math.ceil(capacity / 4);
    return syncedSeats.filter(s => s.row <= maxRows);
  }, [syncedSeats, capacity]);

  const rows = Array.from(new Set(filteredSeats.map((s) => s.row))).sort((a, b) => a - b);
  const selectedCount = useMemo(() => seats.filter(s => s.status === "selected").length, [seats]);

  return (
    <div className="relative flex flex-col items-center p-6 bg-white dark:bg-[#0b1221] rounded-[3.5rem] border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl mx-auto h-[750px] overflow-hidden">
      
      {/* FLOATING NOTIFICATION TOAST */}
      {notification && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[200] animate-bounce pointer-events-none">
          <div className="bg-indigo-600 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-indigo-400/50 backdrop-blur-md">
            <Sparkles size={18} className="text-yellow-300" />
            <span className="text-[11px] font-black uppercase tracking-wider">{notification}</span>
          </div>
        </div>
      )}

      {/* 1. GLASSMORPHISM BARRIER */}
      {isSelectionLocked && (
        <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center p-8 text-center">
           <div className="absolute inset-0 bg-white/60 dark:bg-slate-950/70 backdrop-blur-md" />
           <div className="relative z-10 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-10 rounded-[3rem] shadow-2xl flex flex-col items-center gap-4 max-w-[320px]">
              <div className={`w-16 h-16 rounded-3xl flex items-center justify-center animate-bounce ${isDeparted ? 'bg-red-500/10 text-red-500' : 'bg-indigo-500/10 text-indigo-600'}`}>
                  {isDeparted ? <AlertCircle size={32} /> : <Bus size={32} />}
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase">
                {isDeparted ? "Trip Departed" : "Action Required"}
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
                {isDeparted 
                  ? "This bus has already left the terminal. Please select a later schedule." 
                  : "Please select a travel date and fleet unit to view available seats."}
              </p>
           </div>
        </div>
      )}

      {/* 2. BUS HEADER INFO */}
      <div className={`w-full mb-6 flex justify-between items-center px-4 transition-all ${isSelectionLocked ? 'blur-md grayscale' : ''}`}>
        <div className="flex flex-col">
           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Fleet Unit</span>
           <div className="flex items-center gap-2">
            <span className="text-xl font-black text-slate-900 dark:text-white uppercase">{activeBusId || "---"}</span>
            {!isSelectionLocked && <div className="w-2 h-2 rounded-full bg-green-500 animate-ping" />}
           </div>
        </div>
        {isLoading && <Loader2 className="animate-spin text-indigo-500" size={20} />}
        <div className="text-right">
           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Capacity</span>
           <span className="text-xl font-black text-slate-900 dark:text-white block">{capacity} SEATS</span>
        </div>
      </div>

      {/* 3. DRIVER AREA */}
      <div className={`w-full mb-8 px-8 py-5 rounded-[2rem] bg-slate-900 dark:bg-black border-b-[8px] border-slate-800 shadow-xl z-20 transition-all ${isSelectionLocked ? 'blur-md' : ''}`}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center border-2 border-slate-700">
            <CircleDot size={24} className="text-yellow-500 animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] font-black uppercase tracking-[0.3em] text-yellow-500 block">Online</span>
            <span className="text-sm font-black text-white uppercase">Driver Cockpit</span>
          </div>
        </div>
      </div>

      {/* 4. DYNAMIC SEAT GRID */}
      <div className={`relative flex-1 w-full overflow-y-auto no-scrollbar transition-all ${isSelectionLocked ? 'blur-xl opacity-20' : 'opacity-100'}`}>
        <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-12 bg-slate-50 dark:bg-slate-900/40 border-x border-dashed border-slate-200 dark:border-slate-800" />
        <div className="flex flex-col items-center gap-5 w-full pb-32">
          {rows.map((rowNum) => {
            const rowSeats = filteredSeats.filter((s) => s.row === rowNum);
            return (
              <div key={rowNum} className="flex items-center justify-center w-full z-10 group">
                <div className="w-8 text-[10px] font-black text-slate-300 dark:text-slate-700">{rowNum}</div>
                <div className="flex gap-3">
                  {["A", "B"].map(col => {
                    const s = rowSeats.find(seat => seat.col === col);
                    return s ? <SeatButton key={s.id} seat={s} onClick={() => onSeatClick(s.id)} /> : <div key={col} className="w-14" />;
                  })}
                </div>
                <div className="w-12 flex items-center justify-center">
                    <ChevronUp size={14} className="text-slate-200 dark:text-slate-800 opacity-30" />
                </div>
                <div className="flex gap-3">
                  {["C", "D"].map(col => {
                    const s = rowSeats.find(seat => seat.col === col);
                    return s ? <SeatButton key={s.id} seat={s} onClick={() => onSeatClick(s.id)} /> : <div key={col} className="w-14" />;
                  })}
                </div>
                <div className="w-8" />
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. FLOATING CHECKOUT FOOTER */}
      {selectedCount > 0 && !isSelectionLocked && (
        <div className="absolute bottom-10 left-6 right-6 animate-in slide-in-from-bottom-10 z-[110]">
           <div className="bg-slate-900 dark:bg-slate-800 p-5 rounded-[2.5rem] flex items-center justify-between shadow-2xl border border-white/10">
              <div className="flex items-center gap-4">
                <div className="bg-green-500 p-3 rounded-2xl text-white">
                  <Armchair size={24} className="fill-current" />
                </div>
                <div className="text-left text-white">
                  <span className="text-[10px] font-black uppercase text-white/50 block leading-none">Selected</span>
                  <span className="text-xl font-black">{selectedCount} Units</span>
                </div>
              </div>
              <button 
                onClick={onCheckout}
                className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all active:scale-95"
              >
                Checkout
              </button>
           </div>
        </div>
      )}
    </div>
  );
}