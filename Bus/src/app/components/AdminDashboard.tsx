import React, { useEffect, useState, useMemo } from 'react';
import { Trash2, Bus, RefreshCw, ShieldCheck, Loader2, AlertCircle, Calendar, CreditCard, MapPin, Search, X } from 'lucide-react';

interface Booking {
  id: number;
  booking_ref: string;
  passenger_name: string;
  passenger_email: string;
  passenger_phone: string;
  passenger_type: string;
  id_number: string;
  bus_id: string;
  origin: string;
  destination: string;
  travel_date: string;
  departure_time: string;
  total_fare: number;
  payment_method: string;
  status: 'PAID' | 'PENDING' | 'CANCELLED' | 'ARRIVED';
  seat_list: string;
  created_at: string;
}

export function AdminDashboard() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedBusFilter, setSelectedBusFilter] = useState("ALL");
  const [filterDate, setFilterDate] = useState(""); // Mas maganda kung empty sa simula para makita lahat o manual select
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/admin/bookings');
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleUpdateStatus = async (ref: string, newStatus: string) => {
    setActionLoading(ref);
    
    // Optimistic Update: I-update agad ang UI para mabilis tignan
    const originalBookings = [...bookings];
    setBookings(prev => prev.map(b => b.booking_ref === ref ? { ...b, status: newStatus as any } : b));

    try {
      const response = await fetch(`http://localhost:5000/api/admin/bookings/${ref}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (!response.ok) throw new Error("Failed update");
      
    } catch (err) {
      alert("Hindi na-update ang status sa server. I-re-refresh ang listahan.");
      setBookings(originalBookings); // I-balik sa dati kung nag-fail
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (ref: string) => {
    if (!window.confirm(`Sigurado ka bang i-cacancel ang Booking ${ref}? Matatanggal din ang reserved seats nito.`)) return;
    
    setActionLoading(ref);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/bookings/${ref}`, { method: 'DELETE' });
      if (res.ok) {
        setBookings(prev => prev.filter(b => b.booking_ref !== ref));
      } else {
        alert("Failed to delete booking.");
      }
    } catch (err) {
      console.error("Delete Error:", err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredData = useMemo(() => {
    return bookings.filter(b => {
      const busMatch = selectedBusFilter === "ALL" || b.bus_id === selectedBusFilter;
      const dateMatch = filterDate === "" || b.travel_date === filterDate;
      const searchMatch = b.passenger_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          b.booking_ref.toLowerCase().includes(searchTerm.toLowerCase());
      return busMatch && dateMatch && searchMatch;
    });
  }, [bookings, selectedBusFilter, filterDate, searchTerm]);

  const busStats = useMemo(() => {
    const stats: Record<string, number> = {};
    // Stats calculation based sa date filter kung meron
    const targetData = filterDate ? bookings.filter(b => b.travel_date === filterDate) : bookings;
    targetData.forEach(b => {
      const count = b.seat_list ? b.seat_list.split(',').length : 0;
      stats[b.bus_id] = (stats[b.bus_id] || 0) + count;
    });
    return stats;
  }, [bookings, filterDate]);

  return (
    <div className="space-y-8 p-6 animate-in fade-in duration-700">
      
      {/* 1. HEADER & SEARCH/DATE CONTROLS */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
            <div className="p-4 bg-yellow-400 rounded-3xl text-slate-900 shadow-lg shadow-yellow-400/20">
                <ShieldCheck size={28} />
            </div>
            <div>
                <h2 className="text-2xl font-black uppercase tracking-tighter dark:text-white">Fleet Terminal</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Management & Manifest System</p>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
            {/* Search Bar */}
            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-yellow-500 transition-colors" size={16} />
                <input 
                    type="text"
                    placeholder="Search name or ref..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-yellow-400 w-64 transition-all"
                />
            </div>

            {/* Date Filter */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 px-4 py-3 rounded-2xl border border-slate-100 dark:border-slate-700">
                <Calendar size={16} className="text-yellow-500" />
                <input 
                    type="text" 
                    value={filterDate} 
                    onChange={(e) => setFilterDate(e.target.value)}
                    placeholder="MM/DD/YYYY"
                    className="bg-transparent border-none outline-none text-xs font-black uppercase w-28 dark:text-white placeholder:text-slate-400"
                />
                {filterDate && <X size={14} className="cursor-pointer text-slate-400 hover:text-red-500" onClick={() => setFilterDate("")} />}
            </div>

            <button onClick={fetchBookings} className="p-3.5 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg">
                <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
        </div>
      </div>

      {/* 2. BUS SELECTION CARDS */}
      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        {["BMB-LUX-001", "BMB-STD-102", "BMB-ECO-203", "BMB-LUX-004"].map(busId => {
          const occupied = busStats[busId] || 0;
          const capacity = busId.includes('LUX') ? 25 : busId.includes('STD') ? 45 : 60;
          const isFull = occupied >= capacity;

          return (
            <button 
              key={busId}
              onClick={() => setSelectedBusFilter(busId)}
              className={`flex-shrink-0 p-6 rounded-[2.5rem] border-2 transition-all text-left w-64 ${
                selectedBusFilter === busId 
                ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-400/10 shadow-lg scale-105' 
                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-xl ${isFull ? 'bg-red-500/10 text-red-500' : 'bg-yellow-500/10 text-yellow-600'}`}>
                  <Bus size={20} />
                </div>
                <span className={`text-[9px] font-black px-2 py-1 rounded-md ${isFull ? 'bg-red-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>
                  {isFull ? 'FULL' : 'ACTIVE'}
                </span>
              </div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{busId}</p>
              <h4 className="text-xl font-black dark:text-white mt-1">{occupied} / {capacity}</h4>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-4 overflow-hidden">
                <div className={`h-full transition-all duration-500 ${isFull ? 'bg-red-500' : 'bg-yellow-400'}`} style={{ width: `${Math.min((occupied/capacity)*100, 100)}%` }} />
              </div>
            </button>
          );
        })}
        <button onClick={() => setSelectedBusFilter("ALL")} className={`flex-shrink-0 px-10 rounded-[2.5rem] border-2 font-black text-[10px] uppercase tracking-widest transition-all ${selectedBusFilter === "ALL" ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-white text-slate-400 border-slate-100 dark:bg-slate-900 dark:border-slate-800'}`}>
          All Units
        </button>
      </div>

      {/* 3. PASSENGER MANIFEST TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800">
                <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Passenger & Trip</th>
                <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Bus & Seats</th>
                <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Fare</th>
                <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Status Management</th>
                <th className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={5} className="p-20 text-center"><Loader2 className="animate-spin mx-auto text-yellow-500" size={40} /></td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan={5} className="p-20 text-center font-bold uppercase tracking-widest text-slate-400 italic">No matches found for current filters</td></tr>
              ) : filteredData.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/30 transition-colors group">
                  <td className="p-6">
                    <div className="flex flex-col">
                      <span className="font-black text-sm uppercase dark:text-white group-hover:text-yellow-600 transition-colors">{b.passenger_name}</span>
                      <span className="text-[10px] text-blue-500 font-black tracking-widest">{b.booking_ref}</span>
                      <div className="flex items-center gap-2 mt-2 text-slate-400">
                        <MapPin size={12} className="text-yellow-500" />
                        <span className="text-[10px] font-bold uppercase">{b.origin} → {b.destination}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex flex-col gap-2">
                      <span className="w-fit px-2 py-1 bg-slate-900 text-white dark:bg-slate-800 rounded text-[9px] font-black tracking-tighter">{b.bus_id}</span>
                      <div className="flex flex-wrap gap-1">
                        {b.seat_list?.split(',').map(s => (
                          <span key={s} className="px-2 py-0.5 bg-yellow-400 text-slate-900 rounded text-[9px] font-black">{s}</span>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-green-600">₱{Number(b.total_fare).toLocaleString()}</span>
                      <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase">
                          <CreditCard size={10} />
                          {b.payment_method || 'CASH'}
                      </div>
                    </div>
                  </td>
                  <td className="p-6">
                    <select 
                      value={b.status}
                      disabled={actionLoading === b.booking_ref}
                      onChange={(e) => handleUpdateStatus(b.booking_ref, e.target.value)}
                      className={`text-[10px] font-black uppercase px-3 py-2 rounded-xl border-2 outline-none cursor-pointer transition-all
                        ${b.status === 'PAID' ? 'bg-green-500/10 border-green-500 text-green-600' : 
                          b.status === 'ARRIVED' ? 'bg-blue-500/10 border-blue-500 text-blue-600' :
                          b.status === 'PENDING' ? 'bg-yellow-500/10 border-yellow-500 text-yellow-600' : 
                          'bg-red-500/10 border-red-500 text-red-600'}`}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="PAID">Paid</option>
                      <option value="ARRIVED">Arrived</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </td>
                  <td className="p-6 text-right">
                    <button 
                      onClick={() => handleDelete(b.booking_ref)}
                      disabled={actionLoading === b.booking_ref}
                      className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-2xl transition-all active:scale-90"
                    >
                      {actionLoading === b.booking_ref ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}