import React, { useEffect, useState, useMemo } from 'react';
import { Trash2, Bus, RefreshCw, ShieldCheck, Loader2, Calendar, MapPin, Search, X, Eye, Printer, TrendingUp } from 'lucide-react';
import { TicketPreview, BUS_FLEET } from "./TicketPreview";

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
  const [filterDate, setFilterDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [previewTicket, setPreviewTicket] = useState<Booking | null>(null);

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

  const getActiveBusObject = (busId: string) => {
    return BUS_FLEET.find(b => b.id === busId) || BUS_FLEET[0];
  };

  const handleUpdateStatus = async (ref: string, newStatus: string) => {
    if (newStatus === 'CANCELLED') {
      const confirmCancel = window.confirm(
        `Cancel Booking ${ref}?\n\n` + 
        `Note: The record will remain in the list, but the seats will become VACANT for this date.`
      );
      if (!confirmCancel) return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/admin/bookings/${ref}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (response.ok) {
        fetchBookings();
      }
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  const handleDelete = async (ref: string) => {
    if (!window.confirm("Permanently delete this record from the database?")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/bookings/${ref}`, { method: 'DELETE' });
      if (res.ok) {
        setBookings(prev => prev.filter(b => b.booking_ref !== ref));
        if (previewTicket?.booking_ref === ref) setPreviewTicket(null);
      }
    } catch (err) {
      console.error("Delete Error:", err);
    }
  };

  const handlePrintAction = () => {
    const printContent = document.getElementById('printable-ticket-content');
    if (!printContent || !previewTicket) return;

    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Ticket_${previewTicket.booking_ref}</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
              body { font-family: 'Inter', sans-serif; background: white !important; padding: 20px; }
              * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            </style>
          </head>
          <body>
            <div class="max-w-md mx-auto">${printContent.innerHTML}</div>
            <script>
              window.onload = () => {
                setTimeout(() => { window.print(); window.close(); }, 500);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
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

  // Updated logic: Occupancy depends on both Bus ID AND Filtered Date
  const occupancyStats = useMemo(() => {
    const stats: Record<string, number> = {};
    bookings.forEach(b => {
      // Only count seats if NOT cancelled AND matches the currently filtered date
      const matchesDate = filterDate === "" || b.travel_date === filterDate;
      if (b.seat_list && b.status !== 'CANCELLED' && matchesDate) {
        const count = b.seat_list.split(',').length;
        stats[b.bus_id] = (stats[b.bus_id] || 0) + count;
      }
    });
    return stats;
  }, [bookings, filterDate]);

  const availableDates = useMemo(() => {
    return Array.from(new Set(bookings.map(b => b.travel_date))).sort();
  }, [bookings]);

  return (
    <div className="space-y-8 p-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      
      {/* HEADER & FILTERS */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-600 rounded-3xl text-white shadow-lg shadow-indigo-200">
                <ShieldCheck size={28} />
            </div>
            <div>
                <h2 className="text-2xl font-black uppercase dark:text-white tracking-tight">Fleet Terminal</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Live Administrative Portal</p>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                  type="text"
                  placeholder="Search passenger or ref..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl text-xs font-bold dark:text-white outline-none w-64 focus:ring-2 ring-indigo-500/20"
              />
            </div>
            <select 
                value={filterDate} 
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800/50 px-4 py-3 rounded-2xl border border-slate-100 dark:border-slate-700 text-xs font-black dark:text-white outline-none"
            >
                <option value="">All Schedule Dates</option>
                {availableDates.map(date => <option key={date} value={date}>{date}</option>)}
            </select>
            <button onClick={fetchBookings} className="p-3.5 bg-slate-900 dark:bg-indigo-600 text-white rounded-2xl transition-all hover:scale-105 active:scale-95">
                <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
        </div>
      </div>

      {/* BUS OCCUPANCY STATS */}
      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        <button onClick={() => setSelectedBusFilter("ALL")} className={`flex-shrink-0 p-6 rounded-[2.5rem] border-2 w-40 text-left transition-all ${selectedBusFilter === "ALL" ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-400/10' : 'bg-white dark:bg-slate-900 border-transparent'}`}>
            <p className="text-[10px] font-black text-slate-400 uppercase">View</p>
            <h4 className="text-xl font-black dark:text-white uppercase">All Units</h4>
        </button>
        {BUS_FLEET.map(bus => {
          const occupied = occupancyStats[bus.id] || 0;
          const percentage = (occupied / bus.capacity) * 100;
          return (
            <button key={bus.id} onClick={() => setSelectedBusFilter(bus.id)} className={`flex-shrink-0 p-6 rounded-[2.5rem] border-2 w-64 text-left transition-all ${selectedBusFilter === bus.id ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-400/10' : 'bg-white dark:bg-slate-900 border-transparent shadow-sm'}`}>
              <div className="flex justify-between items-start">
                <p className="text-[10px] font-black text-slate-400 uppercase">{bus.id}</p>
                {percentage > 80 && <TrendingUp size={14} className="text-red-500" />}
              </div>
              <h4 className="text-xl font-black dark:text-white">{occupied} / {bus.capacity} <span className="text-[10px] text-slate-400 font-bold ml-1">Occupied</span></h4>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full mt-4 overflow-hidden">
                <div className={`h-full transition-all duration-1000 ${percentage > 90 ? 'bg-red-500' : 'bg-indigo-500'}`} style={{ width: `${percentage}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* BOOKINGS TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <h3 className="font-black text-sm uppercase dark:text-white tracking-widest">Master Manifest</h3>
            <span className="text-[10px] font-black px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full dark:text-slate-400 uppercase">
              {filteredData.length} Results Found
            </span>
        </div>
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50/50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 text-[10px] font-black uppercase text-slate-400 tracking-tighter">
              <th className="p-6">Passenger Details</th>
              <th className="p-6">Bus & Seat List</th>
              <th className="p-6">Schedule Date</th>
              <th className="p-6">Total Fare</th>
              <th className="p-6">Status</th>
              <th className="p-6 text-right">Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={6} className="p-20 text-center"><Loader2 className="animate-spin mx-auto text-indigo-500" size={40} /></td></tr>
            ) : filteredData.length === 0 ? (
              <tr><td colSpan={6} className="p-20 text-center text-slate-400 font-bold uppercase text-xs tracking-widest">No matching records found</td></tr>
            ) : (
              filteredData.map((b) => (
                <tr key={b.id} className={`hover:bg-slate-50/50 dark:hover:bg-slate-950/30 transition-colors ${b.status === 'CANCELLED' ? 'opacity-50 grayscale' : ''}`}>
                  <td className="p-6">
                    <span className="font-black text-sm uppercase dark:text-white block">{b.passenger_name}</span>
                    <span className="text-[10px] text-indigo-500 font-black">{b.booking_ref}</span>
                  </td>
                  <td className="p-6">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 bg-slate-900 dark:bg-slate-700 text-white rounded text-[9px] font-black uppercase">{b.bus_id}</span>
                      <span className={`text-[10px] font-black ${b.status === 'CANCELLED' ? 'line-through text-slate-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                          {b.seat_list}
                      </span>
                    </div>
                  </td>
                  <td className="p-6">
                    <span className="text-[11px] font-bold dark:text-slate-300">{b.travel_date}</span>
                    <span className="text-[9px] block text-slate-400 font-black">{b.departure_time}</span>
                  </td>
                  <td className="p-6 font-black text-emerald-600">₱{b.total_fare.toLocaleString()}</td>
                  <td className="p-6">
                    <select 
                      value={b.status} 
                      onChange={(e) => handleUpdateStatus(b.booking_ref, e.target.value)}
                      className={`text-[10px] font-black uppercase px-3 py-2 rounded-xl border-2 dark:bg-slate-800 dark:text-white transition-all outline-none
                        ${b.status === 'CANCELLED' ? 'border-red-500 text-red-500' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'}`}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="PAID">Paid</option>
                      <option value="ARRIVED">Arrived</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </td>
                  <td className="p-6 text-right space-x-2">
                    <button onClick={() => setPreviewTicket(b)} title="View Ticket" className="p-3 bg-slate-100 dark:bg-slate-800 dark:text-white rounded-xl hover:bg-indigo-600 hover:text-white transition-all">
                      <Eye size={18}/>
                    </button>
                    <button onClick={() => handleDelete(b.booking_ref)} title="Delete Record" className="p-3 text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* TICKET PREVIEW MODAL */}
      {previewTicket && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-lg relative my-auto">
            <div className="flex justify-end mb-4">
                <button onClick={() => setPreviewTicket(null)} className="p-3 bg-white/10 hover:bg-red-500 text-white rounded-full transition-all">
                    <X size={24} />
                </button>
            </div>

            <div id="printable-ticket-content" className="bg-white rounded-[2.5rem] overflow-hidden shadow-2xl">
              <TicketPreview 
                selectedSeats={previewTicket.seat_list.split(',')}
                pricePerSeat={(Number(previewTicket.total_fare) / previewTicket.seat_list.split(',').length)}
                passengerInfo={{ name: previewTicket.passenger_name, from: previewTicket.origin, to: previewTicket.destination }}
                confirmed={true}
                isSaving={false}
                travelDate={previewTicket.travel_date}
                selectedTime={previewTicket.departure_time}
                paymentMethod={previewTicket.payment_method}
                activeBus={getActiveBusObject(previewTicket.bus_id)}
                currentUser={{ fullName: previewTicket.passenger_name }}
                onConfirm={() => {}} onCancel={() => setPreviewTicket(null)} onDateChange={() => {}} onTimeChange={() => {}} onBusChange={() => {}}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
                <button onClick={handlePrintAction} className="py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 transition-all">
                    <Printer size={18}/> Print Ticket
                </button>
                <button onClick={() => setPreviewTicket(null)} className="py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-black text-xs uppercase transition-all">
                    Close Preview
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}