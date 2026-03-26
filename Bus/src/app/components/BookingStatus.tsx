import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Bus, 
  MapPin, 
  Ticket, 
  CreditCard,
  ArrowRight
} from 'lucide-react';

// Siguraduhin na ang URL ay tumutugma sa iyong Node.js server
const socket = io('http://localhost:5000');

interface BookingStatusProps {
  bookingData: {
    booking_ref: string;
    passenger_name: string;
    origin: string;
    destination: string;
    bus_id: string;
    total_fare: number;
    initial_status: 'PAID' | 'PENDING' | 'CANCELLED' | 'ARRIVED';
  };
}

export function BookingStatus({ bookingData }: BookingStatusProps) {
  const [status, setStatus] = useState(bookingData.initial_status);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    // Pakikinig sa real-time update mula sa Admin via Socket.io
    socket.on('statusUpdate', (data) => {
      if (data.booking_ref === bookingData.booking_ref) {
        setIsUpdating(true);
        
        // Maikling delay para sa "smooth" transition effect
        setTimeout(() => {
          setStatus(data.status);
          setIsUpdating(false);

          // Mag-trigger ng confetti kung naging PAID ang status
          if (data.status === 'PAID') {
            triggerConfetti();
          }
        }, 800);
      }
    });

    return () => {
      socket.off('statusUpdate');
    };
  }, [bookingData.booking_ref]);

  const triggerConfetti = () => {
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#fbbf24', '#f59e0b', '#000000']
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#fbbf24', '#f59e0b', '#000000']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  return (
    <div className={`max-w-md mx-auto bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 transition-all duration-500 overflow-hidden shadow-2xl ${
      status === 'PAID' ? 'border-green-500/30' : 'border-slate-100 dark:border-slate-800'
    }`}>
      
      {/* Ticket Header */}
      <div className={`p-8 text-center transition-colors duration-500 ${
        status === 'PAID' ? 'bg-green-500' : 'bg-slate-900'
      }`}>
        <div className="inline-flex p-4 rounded-full bg-white/20 mb-4 animate-bounce">
          <Ticket className="text-white" size={32} />
        </div>
        <h2 className="text-white font-black uppercase tracking-tighter text-2xl">Trip Ticket</h2>
        <p className="text-white/60 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">
          Ref: {bookingData.booking_ref}
        </p>
      </div>

      <div className="p-8 space-y-6 relative">
        {/* Loading Overlay kapag nag-uupdate */}
        {isUpdating && (
          <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-b-[2.5rem]">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Updating Ticket...</p>
            </div>
          </div>
        )}

        {/* Route Info */}
        <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[2rem]">
          <div className="text-center">
            <p className="text-[9px] font-black text-slate-400 uppercase">Origin</p>
            <p className="font-black dark:text-white uppercase">{bookingData.origin}</p>
          </div>
          <ArrowRight className="text-yellow-500" />
          <div className="text-center">
            <p className="text-[9px] font-black text-slate-400 uppercase">Destination</p>
            <p className="font-black dark:text-white uppercase">{bookingData.destination}</p>
          </div>
        </div>

        {/* Passenger Details */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1">
              <Bus size={10} /> Bus Unit
            </p>
            <p className="text-sm font-bold dark:text-white">{bookingData.bus_id}</p>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1 justify-end">
              <CreditCard size={10} /> Fare Paid
            </p>
            <p className="text-sm font-black text-green-600">₱{bookingData.total_fare.toLocaleString()}</p>
          </div>
        </div>

        {/* Real-time Status Banner */}
        <div className={`p-6 rounded-[2rem] border-2 flex items-center gap-4 transition-all duration-500 ${
          status === 'PAID' 
            ? 'bg-green-500/10 border-green-500 text-green-700' 
            : 'bg-yellow-500/10 border-yellow-500 text-yellow-700'
        }`}>
          <div className={`p-3 rounded-xl ${status === 'PAID' ? 'bg-green-500 text-white' : 'bg-yellow-500 text-white'}`}>
            {status === 'PAID' ? <CheckCircle2 size={24} /> : <Clock size={24} />}
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Payment Status</p>
            <p className="text-xl font-black uppercase tracking-tighter">{status}</p>
          </div>
        </div>

        {status === 'PAID' ? (
          <button className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-black transition-all shadow-xl active:scale-95">
            Download E-Ticket
          </button>
        ) : (
          <p className="text-center text-[10px] font-bold text-slate-400 uppercase italic">
            Waiting for admin to verify your payment...
          </p>
        )}
      </div>
    </div>
  );
}