import React, { useState } from 'react';
import { Lock, User, UserPlus, LogIn, ShieldCheck, Mail, AlertCircle } from 'lucide-react';

interface AuthProps {
  onLoginSuccess: (user: any) => void;
}

export function Auth({ onLoginSuccess }: AuthProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: ''
  });

  // --- HCI VALIDATION LOGIC ---
  const validateForm = () => {
    if (isRegister) {
      if (!formData.fullName.trim()) return "Full Name is required";
      if (!formData.email.includes('@')) return "Please enter a valid Email Address";
    }
    if (!formData.username.trim()) return "Username is required";
    if (formData.password.length < 6) return "Password must be at least 6 characters";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 1. Client-Side Validation (Error Prevention)
    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    
    const endpoint = isRegister ? '/api/register' : '/api/login';
    const payload = isRegister 
      ? formData 
      : { username: formData.username, password: formData.password };
    
    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        if (isRegister) {
          alert("✨ Account Created! You can now login.");
          setIsRegister(false);
          setFormData({ username: '', email: '', password: '', fullName: '' });
        } else {
          onLoginSuccess(data.user);
        }
      } else {
        setErrorMsg(data.message || "Invalid Credentials");
      }
    } catch (err) {
      setErrorMsg("Server Unreachable (Port 5000)");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto animate-in fade-in zoom-in duration-500">
      <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border border-slate-200 dark:border-slate-800 shadow-2xl shadow-slate-200/60 dark:shadow-none">
        
        {/* Header Icon */}
        <div className="flex justify-center mb-8">
          <div className="w-20 h-20 bg-yellow-400 rounded-3xl flex items-center justify-center shadow-lg shadow-yellow-400/30">
            {isRegister ? <UserPlus className="text-slate-900" size={32} /> : <ShieldCheck className="text-slate-900" size={32} />}
          </div>
        </div>

        <div className="text-center mb-10">
          <h2 className="text-3xl font-black uppercase tracking-tighter text-slate-800 dark:text-slate-100">
            {isRegister ? "New Traveler" : "Bumble Login"}
          </h2>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-2">
            {isRegister ? "Create your passenger account" : "Authorized Personnel & Passengers"}
          </p>
        </div>

        {/* Improved Error Alert Display */}
        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border-l-4 border-red-500 rounded-r-2xl flex items-center gap-3 text-red-600 dark:text-red-400 animate-shake">
            <AlertCircle size={18} />
            <span className="text-xs font-bold uppercase tracking-tight">{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* FULL NAME FIELD */}
          {isRegister && (
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Full Name</label>
              <div className="group relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-yellow-500 transition-colors" size={18} />
                <input 
                  type="text" 
                  placeholder="ex. Juan Dela Cruz" 
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-yellow-400 outline-none transition-all text-sm font-bold text-slate-900 dark:text-white"
                  value={formData.fullName}
                  onChange={e => setFormData({...formData, fullName: e.target.value})}
                />
              </div>
            </div>
          )}

          {/* USERNAME FIELD */}
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Username</label>
            <div className="group relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-yellow-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="username" 
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-yellow-400 outline-none transition-all text-sm font-bold text-slate-900 dark:text-white"
                value={formData.username}
                onChange={e => setFormData({...formData, username: e.target.value})}
              />
            </div>
          </div>

          {/* EMAIL FIELD */}
          {isRegister && (
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Email Address</label>
              <div className="group relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-yellow-500 transition-colors" size={18} />
                <input 
                  type="email" 
                  placeholder="name@example.com" 
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-yellow-400 outline-none transition-all text-sm font-bold text-slate-900 dark:text-white"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>
          )}

          {/* PASSWORD FIELD */}
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-4">Password</label>
            <div className="group relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-yellow-500 transition-colors" size={18} />
              <input 
                type="password" 
                placeholder="password" 
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 focus:ring-2 focus:ring-yellow-400 outline-none transition-all text-sm font-bold text-slate-900 dark:text-white"
                value={formData.password}
                onChange={e => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>

          <button 
            disabled={loading}
            className="w-full py-5 bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 text-slate-900 font-black rounded-2xl uppercase tracking-widest text-sm shadow-xl shadow-yellow-400/20 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-slate-900/20 border-t-slate-900 rounded-full animate-spin" />
            ) : (
              <>
                {isRegister ? <UserPlus size={18} /> : <LogIn size={18} />}
                {isRegister ? "Register Now" : "Unlock Dashboard"}
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
          <button 
            type="button"
            disabled={loading}
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg(null);
              setFormData({ username: '', email: '', password: '', fullName: '' });
            }}
            className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors disabled:opacity-30"
          >
            {isRegister ? "Already have an account? Login" : "Don't have an account? Register"}
          </button>
        </div>
      </div>
    </div>
  );
}