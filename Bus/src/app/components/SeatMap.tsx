import React, { useMemo, useEffect, useState } from "react";
import { X, User, CircleDot, Armchair, ChevronUp, Loader2 } from "lucide-react";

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
  selectedDate: string; // Dagdag na prop para sa filtering
}

function SeatButton({ seat, onClick }: { seat: Seat; onClick: () => void }) {
  const isTaken = seat.status === "taken";
  const isSelected = seat.status === "selected";
  const isConfirmed = seat.status === "confirmed";
  const isDisabled = isTaken || isConfirmed;

  const getStyles = () => {
    if (isSelected) return { 
      backgroundColor: "#22c55e", 
      borderColor: "#16a34a", 
      color: "#fff", 
      boxShadow: "0 0 20px rgba(34, 197, 94, 0.4)" 
    };
    if (isConfirmed) return { backgroundColor: "#ef4444", borderColor: "#991b1b", color: "#fff" };
    if (isTaken) return { 
      backgroundColor: "#f1f5f9", 
      borderColor: "#cbd5e1", 
      color: "#cbd5e1" 
    };
    return { backgroundColor: "#ffffff", borderColor: "#cbd5e1", color: "#64748b" };
  };

  return (
    <button
      onClick={onClick}
      disabled={isDisabled}
      className={`relative w-14 h-16 rounded-[14px] border-b-[6px] border-2 flex flex-col items-center justify-center transition-all duration-200 text-sm font-black shadow-md z-10
        ${isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:scale-110 active:scale-95 hover:border-green-500 hover:shadow-xl active:border-b-[2px] active:translate-y-[2px]"}`}
      style={getStyles()}
    >
      {isTaken ? (
        <X size={18} strokeWidth={3} className="opacity-40" />
      ) : (
        <span>{seat.row}{seat.col}</span>
      )}
      <div className={`absolute bottom-2 w-8 h-[2px] rounded-full opacity-10 ${isSelected ? 'bg-black' : 'bg-slate-400'}`}></div>
    </button>
  );
}

export function SeatMap({ seats, onSeatClick, onCheckout, activeBusId, capacity, selectedDate }: SeatMapProps) {
  const [dbTakenSeats, setDbTakenSeats] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // --- CONNECTIVITY LOGIC: Fetch taken seats from MySQL ---
  useEffect(() => {
    const fetchTakenSeats = async () => {
      if (!activeBusId || !selectedDate) return;
      
      setIsLoading(true);
      try {
        const response = await fetch(`http://localhost:5000/api/bookings/taken?busId=${activeBusId}&date=${selectedDate}`);
        const data = await response.json();
        setDbTakenSeats(data); // Inaasahan: ["1A", "2B", etc.]
      } catch (error) {
        console.error("Failed to sync seats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTakenSeats();
  }, [activeBusId, selectedDate]);

  // Merge local state with DB status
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
    <div className="flex flex-col items-center p-6 bg-white dark:bg-[#0b1221] rounded-[3rem] border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl mx-auto max-h-[80vh] overflow-y-auto custom-scrollbar relative">
      
      {/* 1. BUS HEADER INFO */}
      <div className="w-full mb-8 flex justify-between items-center px-4">
        <div className="flex flex-col">
           <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest leading-none">Bus Active</span>
           <span className="text-xl font-black italic text-slate-900 dark:text-white">{activeBusId}</span>
        </div>
        {isLoading && <Loader2 className="animate-spin text-blue-500" size={20} />}
        <div className="text-right">
           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Max Capacity</span>
           <span className="text-xl font-black text-slate-900 dark:text-white block">{capacity} PAX</span>
        </div>
      </div>

      {/* 2. DRIVER AREA */}
      <div className="w-full mb-10 px-8 py-5 rounded-[2rem] bg-slate-900 dark:bg-black flex justify-between items-center border-b-[8px] border-slate-800 shadow-xl z-20">
        <div className="flex items-center gap-4 text-left">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center border-2 border-slate-700">
            <CircleDot size={24} className="text-yellow-500 animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] font-black uppercase tracking-[0.3em] text-yellow-500 block">System Online</span>
            <span className="text-sm font-black uppercase tracking-widest text-white">Driver</span>
          </div>
        </div>
        <div className="p-3 bg-slate-800 rounded-xl border border-slate-700">
            <User size={20} className="text-slate-400" />
        </div>
      </div>

      {/* 3. DYNAMIC SEAT GRID */}
      <div className="relative flex flex-col items-center gap-5 w-full pb-10">
        <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-14 bg-slate-50 dark:bg-slate-900/40 -z-0 border-x-2 border-dashed border-slate-200 dark:border-slate-800"></div>

        {rows.map((rowNum) => {
          const rowSeats = filteredSeats.filter((s) => s.row === rowNum);
          return (
            <div key={rowNum} className="flex items-center justify-center w-full z-10 group">
              <div className="w-8 text-[10px] font-black text-slate-300 dark:text-slate-700 group-hover:text-blue-500 transition-colors">{rowNum}</div>
              
              <div className="flex gap-3">
                {["A", "B"].map(col => {
                  const s = rowSeats.find(seat => seat.col === col);
                  return s ? <SeatButton key={s.id} seat={s} onClick={() => onSeatClick(s.id)} /> : <div key={col} className="w-14" />;
                })}
              </div>

              <div className="w-14 flex-shrink-0 flex items-center justify-center">
                 <ChevronUp size={14} className="text-slate-200 dark:text-slate-800 rotate-0" />
              </div>

              <div className="flex gap-3">
                {["C", "D"].map(col => {
                  const s = rowSeats.find(seat => seat.col === col);
                  return s ? <SeatButton key={s.id} seat={s} onClick={() => onSeatClick(s.id)} /> : <div key={col} className="w-14" />;
                })}
              </div>
              <div className="w-8"></div>
            </div>
          );
        })}
      </div>

      {/* 4. DYNAMIC CHECKOUT FOOTER */}
      {selectedCount > 0 && (
        <div className="sticky bottom-4 mt-4 w-full max-w-sm animate-in zoom-in-95 duration-300 z-30">
           <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.3)] border-2 border-green-500 ring-4 ring-green-500/10">
              <div className="flex items-center gap-3">
                <div className="bg-green-500 p-2.5 rounded-2xl text-white shadow-lg shadow-green-500/30">
                  <Armchair size={22} />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[10px] font-black uppercase text-slate-400">Total Selection</span>
                  <span className="text-lg font-black dark:text-white leading-none tracking-tighter">
                    {selectedCount} {selectedCount === 1 ? 'Seat' : 'Seats'} Locked
                  </span>
                </div>
              </div>
              <button 
                onClick={onCheckout}
                className="px-6 py-4 bg-slate-900 dark:bg-green-500 hover:scale-105 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95"
              >
                Continue
              </button>
           </div>
        </div>
      )}

      <div className="w-full mt-10 py-6 border-t-2 border-dashed border-slate-100 dark:border-slate-800 flex flex-col items-center gap-2">
        <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
        <span className="text-[9px] font-black uppercase tracking-[0.4em] text-slate-400">Bus Rear Exit</span>
      </div>
    </div>
  );
}