import React, { useEffect } from "react";
import { User, Phone, MapPin, CreditCard, IdCard, UserCheck, Lock, Mail } from "lucide-react";
import { LOCATIONS } from "../constants/locations";

export type PassengerType = "Regular" | "Student" | "Senior Citizen" | "PWD";

export interface PassengerInfo {
  name: string;
  phone: string;
  email: string;
  from: string;
  to: string;
  type: PassengerType;
  idNumber?: string;
}

interface PassengerFormProps {
  info: PassengerInfo;
  onChange: (info: PassengerInfo) => void;
  currentUser?: any;
}

export function PassengerForm({ info, onChange, currentUser }: PassengerFormProps) {
  
  // --- SYNC USER DATA FROM DATABASE ---
  useEffect(() => {
    if (currentUser) {
      // Kinukuha natin ang 'fullName' property na galing sa SELECT query ng server.js
      const exactFullName = currentUser.fullName || "NAME NOT SET";
      
      if (info.name !== exactFullName) {
        onChange({ 
          ...info, 
          name: exactFullName, 
          // Defaulting email if available in the user object
          email: currentUser.email || info.email 
        });
      }
    }
  }, [currentUser]); 

  const handleChange = (field: keyof PassengerInfo, value: string) => {
    // Read-only ang name field kapag logged in (Verified Status)
    if (field === "name" && currentUser) return;

    onChange({ ...info, [field]: value });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* COLUMN 1: TRIP ITINERARY */}
      <div className="space-y-5">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500 mb-4 flex items-center gap-2">
          <div className="w-4 h-[2px] bg-blue-500"></div> Trip Itinerary
        </h3>
        
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <MapPin size={12} className="text-blue-500" /> Origin Terminal
          </label>
          <select
            value={info.from}
            onChange={(e) => handleChange("from", e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-4 text-sm font-bold outline-none focus:border-blue-500 transition-all cursor-pointer appearance-none"
          >
            <option value="">Select Terminal</option>
            {LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.name}>{loc.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <MapPin size={12} className="text-red-500" /> Destination
          </label>
          <select
            value={info.to}
            onChange={(e) => handleChange("to", e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-4 text-sm font-bold outline-none focus:border-blue-500 transition-all cursor-pointer appearance-none"
          >
            <option value="">Select Destination</option>
            {LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.name} disabled={loc.name === info.from}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>

        {/* EMAIL FIELD - Mahalaga para sa booking confirmation */}
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Mail size={12} className="text-slate-400" /> Email Address
          </label>
          <input
            type="email"
            placeholder="juan.delacruz@example.com"
            value={info.email}
            onChange={(e) => handleChange("email", e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-4 text-sm font-bold outline-none focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* COLUMN 2: PASSENGER IDENTITY */}
      <div className="space-y-5">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500 mb-4 flex items-center gap-2">
          <div className="w-4 h-[2px] bg-blue-500"></div> Passenger Identity
        </h3>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            {currentUser ? <UserCheck size={12} className="text-emerald-500" /> : <User size={12} />} 
            Full Name {currentUser && <span className="text-[8px] text-emerald-500 font-black italic ml-1 select-none">(Verified)</span>}
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Juan Dela Cruz"
              value={info.name}
              readOnly={!!currentUser} 
              onChange={(e) => handleChange("name", e.target.value)}
              className={`w-full border-2 rounded-2xl px-4 py-4 text-sm font-black outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700 ${
                currentUser 
                  ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-not-allowed' 
                  : 'bg-white dark:bg-slate-950/50 border-slate-100 dark:border-slate-800 focus:border-blue-500'
              }`}
            />
            {currentUser && <Lock size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-700" />}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <CreditCard size={12} /> Passenger Type
            </label>
            <select
              value={info.type}
              onChange={(e) => handleChange("type", e.target.value as PassengerType)}
              className="w-full bg-slate-50 dark:bg-slate-950/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-4 text-sm font-bold outline-none focus:border-blue-500 transition-all cursor-pointer"
            >
              <option value="Regular">Regular</option>
              <option value="Student">Student</option>
              <option value="Senior Citizen">Senior Citizen</option>
              <option value="PWD">PWD</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Phone size={12} /> Contact No.
            </label>
            <input
              type="tel"
              placeholder="09XXXXXXXXX"
              value={info.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950/50 border-2 border-slate-100 dark:border-slate-800 rounded-2xl px-4 py-4 text-sm font-bold outline-none focus:border-blue-500 transition-all placeholder:text-slate-300"
            />
          </div>
        </div>

        {/* DISCOUNT ID VERIFICATION */}
        {info.type !== "Regular" && (
          <div className="animate-in slide-in-from-top-4 duration-500">
            <label className="text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-2 block">
              Required: ID Document Number
            </label>
            <div className="relative">
               <IdCard size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
               <input
                 type="text"
                 placeholder="Enter ID for discount verification"
                 value={info.idNumber || ""}
                 onChange={(e) => handleChange("idNumber", e.target.value)}
                 className="w-full bg-blue-50/20 dark:bg-blue-900/10 border-2 border-dashed border-blue-200 dark:border-blue-800/50 rounded-2xl pl-12 pr-4 py-4 text-sm font-black text-blue-700 dark:text-blue-300 outline-none focus:border-blue-500 transition-all"
               />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}