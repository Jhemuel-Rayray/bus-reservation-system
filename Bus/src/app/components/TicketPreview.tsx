import React, { useState, useEffect } from "react";
import { Bus, ShieldCheck, Loader2, Zap, ChevronRight, ChevronLeft, Calendar, Armchair, Printer } from "lucide-react";
import { LOCATIONS } from "../constants/locations";
import Swal from "sweetalert2";
import { QRCodeSVG } from "qrcode.react";

export const BUS_FLEET = [
  { id: "BMB-LUX-001", type: "Luxury", speed: 65, capacity: 25, baseMultiplier: 1.5, timeSlots: ["08:45 AM", "02:00 PM", "09:00 PM"] },
  { id: "BMB-STD-102", type: "Standard", speed: 55, capacity: 45, baseMultiplier: 1.0, timeSlots: ["10:30 AM", "04:30 PM"] },
  { id: "BMB-ECO-203", type: "Economy", speed: 45, capacity: 60, baseMultiplier: 0.8, timeSlots: ["01:45 PM", "05:00 AM"] },
];

const TicketBarcode = ({ value }: { value: string }) => (
  <div className="flex flex-col items-center mt-2">
    <div className="flex gap-[1px] h-8 items-end opacity-80 scale-90">
      {[...Array(35)].map((_, i) => (
        <div 
          key={i} 
          className="bg-slate-900 dark:bg-slate-200 barcode-bar-print" 
          style={{ width: i % 4 === 0 ? '2px' : '1px', height: `${60 + Math.random() * 40}%` }} 
        />
      ))}
    </div>
    <p className="text-[7px] font-mono mt-1 text-slate-500 tracking-[0.2em] uppercase">{value}</p>
  </div>
);

export function TicketPreview({
  selectedSeats, pricePerSeat, passengerInfo, confirmed,
  isSaving, onConfirm, onCancel, 
  travelDate, onDateChange, selectedTime, onTimeChange, 
  currentUser, activeBus, onBusChange, paymentMethod = "GCash" 
}: any) {
  
  const [timeLeft, setTimeLeft] = useState("");

  const fullName = passengerInfo.name || currentUser?.fullName || "GUEST";
  const activeUser = fullName.trim().split(" ")[0].toUpperCase();

  const fromLocObj = LOCATIONS.find(l => l.name === passengerInfo.from);
  const toLocObj = LOCATIONS.find(l => l.name === passengerInfo.to);
  const travelDistance = (fromLocObj && toLocObj) ? Math.abs(toLocObj.km - fromLocObj.km) : 0;
  const today = new Date().toLocaleDateString('en-CA'); 

  useEffect(() => { if (!travelDate || travelDate < today) onDateChange(today); }, [today]);

  const finalPricePerSeat = pricePerSeat * (activeBus?.baseMultiplier || 1);
  const isPaid = paymentMethod !== "Cash";
  
  const ticketID = `BMB-${activeBus.id.split('-')[2]}-${activeUser.substring(0,3)}-${Math.random().toString(36).substring(7,11)}`.toUpperCase();

  const parseDateTime = (dateStr: string, timeStr: string) => {
    if (!dateStr || !timeStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    const timeMatch = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!timeMatch) return null;
    let h = parseInt(timeMatch[1]);
    if (timeMatch[3].toUpperCase() === 'PM' && h < 12) h += 12;
    if (timeMatch[3].toUpperCase() === 'AM' && h === 12) h = 0;
    return new Date(y, m - 1, d, h, parseInt(timeMatch[2]));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const departure = parseDateTime(travelDate, selectedTime);
      if (!departure) return;
      const now = new Date();
      const diff = departure.getTime() - now.getTime();
      if (diff < 0) setTimeLeft("DEPARTED");
      else {
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${h}h ${m}m ${s}s left`);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedTime, travelDate]);

  const arrival = (() => {
    const departure = parseDateTime(travelDate, selectedTime);
    if (!departure || travelDistance === 0) return null;
    const travelMins = Math.round((travelDistance / activeBus.speed) * 60) + 30; 
    return { time: new Date(departure.getTime() + travelMins * 60000).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }) };
  })();

  const handleBusSwitch = (direction: 'next' | 'prev') => {
    const currentIndex = BUS_FLEET.findIndex(b => b.id === activeBus.id);
    const nextIndex = direction === 'next' ? (currentIndex + 1) % BUS_FLEET.length : (currentIndex - 1 + BUS_FLEET.length) % BUS_FLEET.length;
    onBusChange(BUS_FLEET[nextIndex]);
    onTimeChange(BUS_FLEET[nextIndex].timeSlots[0]);
  };

  const handleCancelWithAlert = () => {
    const isDark = document.documentElement.classList.contains('dark');
    Swal.fire({
      title: 'Cancel Reservation?',
      text: "Mawawala ang record ng iyong current ticket.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, cancel it',
      cancelButtonText: 'No, keep it',
      background: isDark ? '#1e293b' : '#fff',
      color: isDark ? '#fff' : '#1e293b',
    }).then((result) => {
      if (result.isConfirmed) {
        onCancel();
        Swal.fire({ 
          icon: 'success', 
          title: 'Cancelled', 
          timer: 1000, 
          showConfirmButton: false,
          background: isDark ? '#1e293b' : '#fff',
          color: isDark ? '#fff' : '#1e293b'
        });
      }
    });
  };

  return (
    <div className="relative w-full max-w-lg flex flex-col items-center p-4 antialiased">
      
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          #ticket-preview { 
            box-shadow: none !important; 
            border: 2px solid #e2e8f0 !important;
            background: white !important;
            width: 100% !important;
            color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .dark #ticket-preview { background: white !important; border-color: #e2e8f0 !important; }
          
          /* Force overall text colors to be dark in print */
          .dark .text-white, .dark .text-emerald-400 { color: #0f172a !important; }
          .dark .bg-slate-950, .dark .bg-slate-900, .dark .bg-slate-900\/50 { background: #f8fafc !important; }
          .dark .border-slate-800 { border-color: #e2e8f0 !important; }

          .seat-badge-print {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
            border: 1px solid #cbd5e1 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .barcode-bar-print {
            background-color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .print-hide-connector {
            display: none !important;
          }

          /* Force black text for the name and prices specifically */
          .print-text-black {
            color: black !important;
          }
        }
      `}} />

      {!confirmed && (
        <div className="w-full mb-8 space-y-4 no-print animate-in fade-in slide-in-from-top-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-xl">
               <label className="text-[10px] font-black text-slate-400 dark:text-emerald-500 uppercase tracking-widest mb-2 flex items-center gap-2"><Calendar size={14} /> Travel Date</label>
               <input type="date" min={today} value={travelDate || today} onChange={(e) => onDateChange(e.target.value)} className="w-full bg-transparent text-lg font-black text-slate-900 dark:text-white outline-none cursor-pointer" />
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-xl flex items-center justify-between">
               <button onClick={() => handleBusSwitch('prev')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"><ChevronLeft size={20}/></button>
               <div className="text-center">
                  <p className="text-[10px] font-black text-emerald-500 uppercase">{activeBus.type}</p>
                  <p className="text-sm font-black text-slate-900 dark:text-white uppercase">{activeBus.id}</p>
               </div>
               <button onClick={() => handleBusSwitch('next')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"><ChevronRight size={20}/></button>
            </div>
          </div>
          <div className="bg-slate-100 dark:bg-slate-800/50 p-2 rounded-[2.5rem] flex gap-2 overflow-x-auto no-scrollbar border border-transparent dark:border-slate-800">
            {activeBus.timeSlots.map((slot: string) => (
              <button key={slot} onClick={() => onTimeChange(slot)} className={`flex-1 px-6 py-4 rounded-[1.8rem] text-[11px] font-black uppercase transition-all ${selectedTime === slot ? 'bg-emerald-600 text-white shadow-lg scale-105' : 'bg-white dark:bg-slate-900 text-slate-500'}`}>
                {slot}
              </button>
            ))}
          </div>
        </div>
      )}

      <div id="ticket-preview" className={`relative w-full bg-white dark:bg-slate-950 shadow-2xl rounded-[4rem] border-2 transition-all duration-700 ${confirmed ? (isPaid ? 'border-emerald-500' : 'border-blue-500') : 'border-slate-100 dark:border-slate-800'}`}>
        
        <div className={`px-8 py-5 flex items-center justify-center gap-3 text-white font-black uppercase tracking-[0.3em] text-[11px] rounded-t-[3.8rem] print:bg-slate-900 print:text-white ${confirmed ? (isPaid ? 'bg-emerald-600' : 'bg-blue-600') : 'bg-slate-900 dark:bg-slate-800'}`}>
            {confirmed ? <ShieldCheck size={16}/> : <Zap size={16} className="fill-current animate-pulse text-yellow-500"/>}
            {confirmed ? (isPaid ? "Ticket Validated" : "Reserved - Pay at Terminal") : "Booking in Progress"}
        </div>

        <div className="p-10 space-y-8">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                  <h2 className="text-4xl font-black italic tracking-tighter uppercase leading-none text-slate-900 dark:text-white underline decoration-emerald-500 decoration-[6px] underline-offset-4 print:text-black print:no-underline">Bumble Bus</h2>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-2">Class: {activeBus.type}</p>
              </div>
              <div className="flex flex-col items-end gap-3">
                  {confirmed && (
                    <div className={`px-4 py-1.5 rounded-full text-[11px] font-black tracking-widest ${isPaid ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>
                      {isPaid ? "PAID" : "PENDING"}
                    </div>
                  )}
                  <span className={`text-[10px] font-black px-3 py-1 rounded-lg no-print ${timeLeft === "DEPARTED" ? 'bg-red-500 text-white' : 'text-slate-400 border border-slate-200 dark:border-slate-800'}`}>
                    {timeLeft}
                  </span>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 p-8 rounded-[3.5rem] border border-slate-100 dark:border-slate-800 relative print:bg-white print:border-slate-200">
              <div className="flex justify-between items-start relative z-10 gap-4">
                  <div className="flex-[2] min-w-0">
                     <p className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Origin</p>
                     <div className="min-h-[3.5rem] flex flex-col justify-start">
                        {(() => {
                           const parts = (fromLocObj?.name || "---").split('(');
                           return (
                             <>
                                 <p className="font-black text-slate-900 dark:text-white print:text-black uppercase leading-none text-lg truncate">{parts[0].trim()}</p>
                                 {parts[1] && <p className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px] mt-1">({parts[1]}</p>}
                             </>
                           );
                        })()}
                     </div>
                     <p className="text-[11px] font-black text-emerald-500 mt-3">{selectedTime || "00:00 AM"}</p>
                  </div>

                  <div className="flex-1 flex flex-col items-center shrink-0 pt-6 opacity-20 print-hide-connector">
                     <div className="w-full h-[1px] border-b-2 border-dashed border-slate-400 mb-2 no-print" />
                     <Bus size={14} className="text-slate-400" />
                  </div>

                  <div className="flex-[2] min-w-0 text-right">
                     <p className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Destination</p>
                     <div className="min-h-[3.5rem] flex flex-col justify-start items-end">
                        {(() => {
                           const parts = (toLocObj?.name || "---").split('(');
                           return (
                             <>
                                 <p className="font-black text-slate-900 dark:text-white print:text-black uppercase leading-none text-lg truncate">{parts[0].trim()}</p>
                                 {parts[1] && <p className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px] mt-1">({parts[1]}</p>}
                             </>
                           );
                        })()}
                     </div>
                     <p className="text-[11px] font-black text-red-500 mt-3">{arrival?.time || "00:00 PM"}</p>
                  </div>
              </div>
            </div>

            <div className="relative h-px w-full border-t-2 border-dashed border-slate-200 dark:border-slate-800">
               <div className="absolute -left-[3.1rem] -top-3 w-6 h-6 bg-slate-100 dark:bg-slate-900 rounded-full shadow-inner no-print" />
               <div className="absolute -right-[3.1rem] -top-3 w-6 h-6 bg-slate-100 dark:bg-slate-900 rounded-full shadow-inner no-print" />
            </div>

            <div className="grid grid-cols-2 gap-6 py-2 border-b border-slate-100 dark:border-slate-800/50 pb-8">
                <div className="space-y-3">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Seats</p>
                  <div className="flex flex-wrap gap-1.5 max-w-[160px]">
                    {selectedSeats.length > 0 ? selectedSeats.map((seat: string) => (
                      <span key={seat} className="px-2.5 py-1 bg-slate-900 dark:bg-emerald-600 text-white rounded-lg text-[9px] font-black flex items-center gap-1 shrink-0 seat-badge-print">
                        <Armchair size={10} className="fill-current" /> {seat}
                      </span>
                    )) : <span className="text-[10px] text-slate-300 italic font-bold">No selection</span>}
                  </div>
                </div>
                <div className="text-right flex flex-col items-end space-y-3">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Passenger</p>
                  <div className="flex items-center gap-3 justify-end w-full">
                    {/* FIXED NAME COLOR FOR PRINT */}
                    <span className="text-base font-black text-slate-900 dark:text-white print-text-black uppercase tracking-tighter">
                      {activeUser}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white text-xs font-black shadow-md shrink-0 no-print">
                      {activeUser.charAt(0)}
                    </div>
                  </div>
                </div>
            </div>

            <div className="flex justify-between items-end pt-2">
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Total Amount</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-slate-900 dark:text-emerald-400 print-text-black">₱</span>
                    <span className="text-4xl font-black text-slate-900 dark:text-emerald-400 print-text-black tracking-tighter leading-none">
                      {(selectedSeats.length * finalPricePerSeat).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {confirmed && <TicketBarcode value={ticketID} />}
                </div>

                {confirmed && (
                  <div className="p-3 bg-white border-2 border-slate-100 dark:border-emerald-500/30 rounded-[2rem] shadow-xl print:shadow-none print:border-slate-200">
                    <QRCodeSVG 
                      value={ticketID} 
                      size={70} 
                      level="H" 
                      includeMargin={false}
                      className="dark:opacity-90"
                    />
                  </div>
                )}
            </div>
        </div>

        <div className="px-10 pb-12 pt-6 bg-slate-50/50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 rounded-b-[4rem] no-print">
            {!confirmed ? (
              <button onClick={onConfirm} disabled={selectedSeats.length === 0 || isSaving} className="w-full py-7 rounded-[2.5rem] font-black text-[13px] uppercase tracking-[0.3em] shadow-2xl transition-all bg-slate-900 dark:bg-emerald-600 text-white hover:scale-[1.01]">
                 {isSaving ? <Loader2 className="animate-spin mx-auto" /> : "Confirm Reservation"}
              </button>
            ) : (
              <div className="space-y-4">
                <button onClick={() => window.print()} className="w-full py-7 bg-slate-900 dark:bg-emerald-600 text-white rounded-[2.5rem] font-black text-[13px] uppercase tracking-[0.3em] shadow-2xl flex items-center justify-center gap-3">
                  <Printer size={20}/> Print E-Ticket
                </button>
                <button 
                  onClick={() => {
                    onCancel();
                    const isDark = document.documentElement.classList.contains('dark');
                    Swal.fire({ icon: 'success', title: 'Ready', text: 'Select next trip!', timer: 1500, showConfirmButton: false, background: isDark ? '#1e293b' : '#fff', color: isDark ? '#fff' : '#1e293b' });
                  }} 
                  className="w-full py-5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-2 border-slate-200 dark:border-slate-700 rounded-[2rem] font-black text-[11px] uppercase tracking-widest hover:bg-slate-50 transition-all"
                >
                  Book Another Trip
                </button>
                <button 
                  onClick={handleCancelWithAlert}
                  className="w-full py-2 text-red-500 font-black text-[10px] uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity"
                >
                  Cancel Reservation
                </button>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}