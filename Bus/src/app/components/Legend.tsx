import React from "react";
import { X } from "lucide-react";

export function Legend() {
  const items = [
    {
      label: "Available",
      // Senior Fix: Solid white background for high contrast
      className: "bg-white border-slate-300 dark:border-white shadow-sm",
    },
    {
      label: "Selected",
      className: "bg-green-500 border-green-600 shadow-[0_0_15px_rgba(34,197,94,0.4)] animate-pulse",
    },
    {
      label: "Confirmed",
      className: "bg-red-500 border-red-800",
    },
    {
      label: "Taken",
      className: "bg-slate-700 border-slate-900 flex items-center justify-center",
      icon: <X size={10} strokeWidth={4} className="text-slate-400" />,
    },
  ];

  return (
    <div className="sticky top-4 z-40 mb-8 mx-auto w-fit transition-all duration-300">
      <div className="flex items-center gap-4 px-5 py-3 rounded-2xl border border-slate-200/50 dark:border-white/10 backdrop-blur-xl bg-white/70 dark:bg-slate-900/80 shadow-2xl">
        <div className="flex items-center gap-1.5 border-r border-slate-200 dark:border-slate-700 pr-4">
           <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping" />
           <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Legend</span>
        </div>
        
        <div className="flex items-center gap-5">
          {items.map((item) => (
            <div key={item.label} className="flex items-center gap-2.5 group">
              <div className={`w-4 h-4 rounded-md border-2 flex-shrink-0 transition-transform group-hover:scale-110 ${item.className}`}>
                {item.icon}
              </div>
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-300">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}