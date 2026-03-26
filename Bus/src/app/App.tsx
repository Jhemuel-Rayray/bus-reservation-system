import React, { useState, useCallback, useMemo, useEffect } from "react";
import { Bus, ChevronDown, ChevronUp, Sun, Moon, User as UserIcon, CreditCard, Smartphone, Wallet, CheckCircle2, ShieldCheck, Zap, Lock, Smartphone as OtpIcon, History, X, LogOut } from "lucide-react";
import { io } from "socket.io-client"; 
import { SeatMap, Seat } from "./components/SeatMap";
import { LOCATIONS } from "./constants/locations";
import { TicketPreview, BUS_FLEET } from "./components/TicketPreview"; 
import { Legend } from "./components/Legend";
import { AdminDashboard } from "./components/AdminDashboard";
import { Auth } from "./components/Auth";
import { PassengerForm, PassengerInfo } from "./components/PassengerForm"; 
import { BookingHistory } from "./components/BookingHistory"; 
import "../styles/print.css";

const socket = io("http://localhost:5000", {
  transports: ["websocket", "polling"],
  withCredentials: true
});

const ROWS = 15;
const COLS: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];

function generateSeats(): Seat[] {
  const seats: Seat[] = [];
  for (let row = 1; row <= ROWS; row++) {
    for (const col of COLS) {
      const id = `${row}${col}`;
      seats.push({ id, row, col, status: "empty" });
    }
  }
  return seats;
}

function generateBookingRef(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function App() {
  // --- UI States ---
  const [seats, setSeats] = useState<Seat[]>(generateSeats);
  const [confirmed, setConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false); 
  const [otp, setOtp] = useState("");
  const [bookingRef, setBookingRef] = useState(generateBookingRef);
  const [showForm, setShowForm] = useState(true);
  const [activeBus, setActiveBus] = useState(BUS_FLEET[1]); 
  const [paymentMethod, setPaymentMethod] = useState<"GCash" | "PayMaya" | "Card" | "Cash">("Cash");
  const [accountNumber, setAccountNumber] = useState(""); 

  // --- Auth State ---
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const saved = localStorage.getItem("bumble_session");
    return saved ? JSON.parse(saved) : null;
  });

  const [isDark, setIsDark] = useState(() => localStorage.getItem("theme") !== "light");

  const [passengerInfo, setPassengerInfo] = useState<PassengerInfo>({
    name: "", phone: "", email: "", from: "", to: "", type: "Regular", idNumber: ""
  });

  const [finalSelectedSeats, setFinalSelectedSeats] = useState<string[]>([]);
  const TRAVEL_DATE = useMemo(() => new Date().toLocaleDateString("en-PH"), []);
  const DEPARTURE_TIME = activeBus.startTime; 

  const handleDownload = useCallback(() => { window.print(); }, []);

  // --- Reset Logic for Fresh Load ---
  const resetUI = useCallback(() => {
    setSeats(generateSeats());
    setConfirmed(false);
    setFinalSelectedSeats([]);
    setBookingRef(generateBookingRef());
    setPaymentMethod("Cash");
    setAccountNumber("");
    setPassengerInfo({
      name: "", phone: "", email: "", from: "", to: "", type: "Regular", idNumber: ""
    });
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("bumble_session");
    resetUI();
  };

  const fetchTakenSeats = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/bookings/taken?busId=${activeBus.id}&date=${TRAVEL_DATE}`);
      if (response.ok) {
        const takenIds: string[] = await response.json();
        setSeats(prev => prev.map(s => ({
          ...s,
          status: takenIds.includes(s.id) ? "taken" : (s.status === "selected" ? "selected" : "empty")
        })));
      }
    } catch (err) { console.error("Sync failed."); }
  }, [activeBus.id, TRAVEL_DATE]);

  // --- Side Effects ---
  useEffect(() => {
    socket.on("connect", () => console.log("Connected to Server"));
    socket.on("newBookingConfirmed", (data: any) => {
      if (data.busId === activeBus.id && data.date === TRAVEL_DATE) {
        setSeats(prev => prev.map(s => data.seats.includes(s.id) ? { ...s, status: "taken" } : s));
      }
    });
    return () => { socket.off("newBookingConfirmed"); socket.off("connect"); };
  }, [activeBus.id, TRAVEL_DATE]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("bumble_session", JSON.stringify(currentUser));
      setPassengerInfo(prev => ({
        ...prev,
        name: currentUser.fullName || currentUser.username || "",
        email: currentUser.email || ""
      }));
      if (currentUser.role !== 'admin') fetchTakenSeats();
    }
  }, [currentUser, fetchTakenSeats]);

  useEffect(() => {
    const root = window.document.documentElement;
    isDark ? root.classList.add("dark") : root.classList.remove("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }, [isDark]);

  const currentPricePerSeat = useMemo(() => {
    const origin = LOCATIONS.find(l => l.name === passengerInfo.from);
    const dest = LOCATIONS.find(l => l.name === passengerInfo.to);
    if (!origin || !dest || origin.id === dest.id) return 0;
    const distance = Math.abs(dest.km - origin.km);
    let basePrice = (distance <= 5 ? 12.25 : 12.25 + (distance - 5) * 2.45) * (activeBus.baseMultiplier || 1.0);
    if (["Student", "Senior Citizen", "PWD"].includes(passengerInfo.type)) basePrice *= 0.8;
    return basePrice;
  }, [passengerInfo.from, passengerInfo.to, passengerInfo.type, activeBus]);

  const currentSelectedIds = useMemo(() => seats.filter((s) => s.status === "selected").map((s) => s.id), [seats]);
  const displaySeats = confirmed ? finalSelectedSeats : currentSelectedIds;

  const handleSeatClick = useCallback((seatId: string) => {
    if (confirmed) return;
    setSeats((prev) => prev.map((s) => {
      if (s.id !== seatId || s.status === "taken") return s;
      return { ...s, status: s.status === "selected" ? "empty" : "selected" };
    }));
  }, [confirmed]);

  const handleCheckout = useCallback(() => {
    setShowForm(true);
    setTimeout(() => { document.getElementById("travel-info-section")?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 100);
  }, []);

  const handleConfirmInitiation = () => {
    if (currentSelectedIds.length === 0 || isSaving) return alert("Select at least one seat.");
    if (!passengerInfo.from || !passengerInfo.to) { alert("Select Origin/Destination."); setShowForm(true); return; }
    paymentMethod === "Cash" ? handleFinalBooking() : setShowPaymentModal(true);
  };

  const handleFinalBooking = async () => {
    setShowPaymentModal(false);
    setIsSaving(true);
    const bookingData = {
      ref: bookingRef, name: passengerInfo.name, email: passengerInfo.email, phone: passengerInfo.phone,
      type: passengerInfo.type, id_number: passengerInfo.idNumber, from: passengerInfo.from, to: passengerInfo.to,
      seats: currentSelectedIds, date: TRAVEL_DATE, time: DEPARTURE_TIME, total: (currentSelectedIds.length * currentPricePerSeat),
      payment_method: paymentMethod, account_number: paymentMethod === "Cash" ? "COUNTER-PAY" : accountNumber,
      status: paymentMethod === "Cash" ? "PENDING" : "PAID", busId: activeBus.id 
    };
    try {
      const response = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bookingData)
      });
      if (response.ok) {
        socket.emit("newBooking", bookingData);
        setFinalSelectedSeats(currentSelectedIds);
        setConfirmed(true);
        setSeats(prev => prev.map(s => currentSelectedIds.includes(s.id) ? { ...s, status: "confirmed" } : s));
      }
    } catch (err) { alert("Server error."); }
    finally { setIsSaving(false); setOtp(""); }
  };

  return (
    <>
      <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-[#060d1a] text-slate-900 dark:text-slate-100 pb-20 print:hidden transition-colors duration-500">
        <div className="max-w-7xl mx-auto px-6 py-10">
          
          <div className="flex items-center gap-6 mb-12">
            <div className="w-16 h-16 rounded-3xl flex items-center justify-center bg-slate-950 dark:bg-yellow-400 shadow-2xl">
              <Bus size={32} className="text-yellow-400 dark:text-slate-950" />
            </div>
            <div className="flex-1">
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">Bumble Bus</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-1">Passenger Terminal v2.0</p>
            </div>
            
            <div className="flex items-center gap-3">
              {currentUser && (
                <div className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
                  <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center text-slate-900 font-bold text-xs uppercase">
                    {currentUser.username[0]}
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-[10px] font-black uppercase leading-tight">{currentUser.fullName || currentUser.username}</p>
                    <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest">{currentUser.role}</p>
                  </div>
                </div>
              )}
              {currentUser && currentUser.role !== 'admin' && (
                <button onClick={() => setShowHistory(true)} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:text-yellow-500 transition-all flex items-center gap-2">
                  <History size={20} />
                  <span className="text-[10px] font-black uppercase hidden md:inline">My Trips</span>
                </button>
              )}
              <button onClick={() => setIsDark(!isDark)} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {isDark ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-slate-600" />}
              </button>
              {currentUser && (
                <button onClick={handleLogout} className="p-4 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all shadow-sm">
                  <LogOut size={20} />
                </button>
              )}
            </div>
          </div>

          {!currentUser ? (
            <div className="max-w-md mx-auto py-12"><Auth onLoginSuccess={(u) => { resetUI(); setCurrentUser(u); }} /></div>
          ) : currentUser.role === 'admin' ? (
            <AdminDashboard />
          ) : (
            <div className="flex gap-10 items-start flex-col lg:flex-row">
              <div className="flex flex-col gap-8 flex-1 min-w-0">
                
                <section className="relative rounded-[2.5rem] p-8 bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 shadow-xl">
                  <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-3 mb-8"><Zap size={20} className="text-yellow-400 fill-yellow-400" /> 1. Select Seat</h2>
                  <Legend />
                  <div className="flex justify-center py-8 bg-slate-50/50 dark:bg-slate-950/30 rounded-[2.5rem] border border-slate-100 dark:border-slate-800/50 mt-8">
                    <SeatMap seats={seats} onSeatClick={handleSeatClick} onCheckout={handleCheckout} activeBusId={activeBus.id} capacity={activeBus.capacity} selectedDate={TRAVEL_DATE} />
                  </div>
                </section>

                {displaySeats.length > 0 && (
                  <>
                    <section id="travel-info-section" className="rounded-[2.5rem] overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-xl">
                      <button className="w-full px-8 py-7 flex items-center justify-between" onClick={() => setShowForm(!showForm)}>
                        <div className="flex items-center gap-4">
                           <div className="p-3 bg-slate-900 dark:bg-white rounded-2xl text-white dark:text-slate-900"><UserIcon size={20} /></div>
                           <h2 className="text-lg font-black uppercase tracking-tight">2. Travel Information</h2>
                        </div>
                        {showForm ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </button>
                      {showForm && <div className="px-8 pb-10 pt-2"><PassengerForm info={passengerInfo} onChange={setPassengerInfo} currentUser={currentUser} /></div>}
                    </section>

                    <section className="rounded-[2.5rem] p-8 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 shadow-xl">
                      <h2 className="text-lg font-black uppercase tracking-tight mb-8 flex items-center gap-3"><CreditCard className="text-yellow-500" /> 3. Payment Method</h2>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                          { id: "Cash", icon: <Wallet size={24} />, label: "Counter" },
                          { id: "GCash", icon: <Smartphone size={24} />, label: "GCash" },
                          { id: "PayMaya", icon: <Smartphone size={24} />, label: "PayMaya" },
                          { id: "Card", icon: <CreditCard size={24} />, label: "Debit/Credit" }
                        ].map((method) => (
                          <button
                            key={method.id}
                            onClick={() => setPaymentMethod(method.id as any)}
                            className={`p-6 rounded-[2rem] border-2 transition-all flex flex-col items-center gap-3 ${paymentMethod === method.id ? 'border-yellow-400 bg-yellow-400/5 dark:bg-yellow-400/10' : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'}`}
                          >
                            <div className={paymentMethod === method.id ? 'text-yellow-500' : 'text-slate-400'}>{method.icon}</div>
                            <span className="text-[10px] font-black uppercase tracking-widest">{method.label}</span>
                          </button>
                        ))}
                      </div>
                      
                      {paymentMethod !== "Cash" && (
                        <div className="mt-8 animate-in fade-in slide-in-from-top-2">
                          <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3 block">Account / Card Number</label>
                          <div className="relative">
                            <input 
                              type="text" 
                              className="w-full bg-slate-50 dark:bg-slate-950/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl p-4 pl-12 font-bold outline-none focus:border-yellow-400"
                              placeholder={paymentMethod === "Card" ? "0000 0000 0000 0000" : "09XX XXX XXXX"}
                              value={accountNumber}
                              onChange={(e) => setAccountNumber(e.target.value)}
                            />
                            <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                          </div>
                        </div>
                      )}
                    </section>
                  </>
                )}
              </div>

              <aside className="w-full lg:w-[420px] flex-shrink-0 lg:sticky lg:top-8">
                <TicketPreview
                  selectedSeats={displaySeats} pricePerSeat={currentPricePerSeat} passengerInfo={passengerInfo} confirmed={confirmed} isSaving={isSaving}
                  onConfirm={handleConfirmInitiation} onDownload={handleDownload} bookingRef={bookingRef} travelDate={TRAVEL_DATE} departureTime={DEPARTURE_TIME}
                  paymentMethod={paymentMethod} activeBus={activeBus} currentUser={currentUser}
                  onBusChange={(bus) => { if(!confirmed) { setActiveBus(bus); setSeats(generateSeats()); } }}
                />
              </aside>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm">
              <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-center mb-6">
                      <div className="w-16 h-16 bg-yellow-400/10 rounded-full flex items-center justify-center text-yellow-500">
                          {paymentMethod === "Card" ? <Lock size={32} /> : <OtpIcon size={32} />}
                      </div>
                  </div>
                  <h2 className="text-xl font-black text-center uppercase tracking-tight mb-2">Verification</h2>
                  <div className="space-y-4">
                      <input type="password" maxLength={paymentMethod === "Card" ? 3 : 6} placeholder={paymentMethod === "Card" ? "CVV" : "0 0 0 0 0 0"} 
                        className="w-full text-center text-2xl tracking-[0.5em] font-black p-4 rounded-2xl border-2 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:border-yellow-400 outline-none" 
                        value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} />
                      <button onClick={handleFinalBooking} disabled={otp.length < (paymentMethod === "Card" ? 3 : 6)} className="w-full bg-slate-950 dark:bg-yellow-400 text-white dark:text-slate-900 font-black py-4 rounded-2xl transition-all active:scale-95">CONFIRM PAYMENT</button>
                      <button onClick={() => { setShowPaymentModal(false); setOtp(""); }} className="w-full text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cancel</button>
                  </div>
              </div>
          </div>
      )}

     {/* History Modal */}
{showHistory && (
  <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-10 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
    <div className="w-full max-w-4xl bg-white dark:bg-[#0b1424] rounded-[3rem] overflow-hidden relative shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col scale-in-center">
      
      {/* Modal Header */}
      <div className="p-6 md:p-10 border-b border-slate-100 dark:border-slate-800/50 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/30">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-yellow-400 rounded-[1.5rem] text-slate-900 shadow-lg shadow-yellow-400/20">
            <History size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter leading-none">Trip Archive</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">Manage your past and upcoming travels</p>
          </div>
        </div>
        <button 
          onClick={() => setShowHistory(false)} 
          className="p-4 rounded-2xl hover:bg-red-500/10 text-slate-400 hover:text-red-500 transition-all border border-transparent hover:border-red-500/20"
        >
          <X size={24} />
        </button>
      </div>

      {/* Modal Body - Scrolled Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar bg-[#fcfcfc] dark:bg-[#080f1d]">
        {/* Sinisiguro nito na nagre-remount ang component para mag-fetch ulit */}
        <BookingHistory currentUser={currentUser} />
      </div>

      {/* Modal Footer (Optional Decor) */}
      <div className="p-6 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800/50 flex justify-center">
         <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Bumble Bus • Secure Booking System</p>
      </div>
      
    </div>
  </div>
)}

      {/* Print Section */}
      {confirmed && (
        <div id="print-section-wrapper" className="hidden print:block fixed inset-0 z-[99999] bg-white text-black">
          <div className="flex justify-center items-start pt-10 w-full bg-white min-h-screen">
            <div className="w-[450px] bg-white p-4 relative border-2 border-slate-200 rounded-3xl overflow-hidden">
              <TicketPreview
                selectedSeats={finalSelectedSeats} pricePerSeat={currentPricePerSeat} passengerInfo={passengerInfo} confirmed={true} isSaving={false}
                onConfirm={() => {}} onDownload={() => {}} bookingRef={bookingRef} travelDate={TRAVEL_DATE} departureTime={DEPARTURE_TIME}
                paymentMethod={paymentMethod} activeBus={activeBus} onBusChange={() => {}} currentUser={currentUser}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}