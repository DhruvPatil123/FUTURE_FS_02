import React from "react";
import { auth, googleProvider, signInWithPopup } from "../lib/firebase";
import { motion } from "motion/react";
import { LogIn, ArrowRight } from "lucide-react";

export const Login = () => {
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#050505]">
      {/* Visual Side */}
      <div className="hidden lg:block relative overflow-hidden bg-[#111] border-r border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,#312e81_0%,transparent_50%),radial-gradient(circle_at_80%_70%,#1e1b4b_0%,transparent_50%)] opacity-30"></div>
        
        <div className="relative h-full flex flex-col justify-between p-16">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-black font-black text-xl">L</div>
            <span className="text-white font-sans text-2xl font-black tracking-tighter uppercase italic">LeadFlow</span>
          </div>

          <div className="space-y-8">
            <h2 className="text-8xl font-black leading-[0.8] tracking-tighter uppercase">
              LEADS<span className="block bold-stroke">CONTROL</span>
              <span className="block italic text-indigo-500">PROTOCOL</span>
            </h2>
            <p className="text-white/40 font-mono text-[10px] uppercase tracking-[0.3em] leading-relaxed max-w-xs italic">
              // Advanced Client Acquisition Management Strategy. <br/>
              // Deploying in Sector: ASIA_SE1.
            </p>
          </div>

          <div className="flex items-center space-x-8 text-white/10 font-mono text-[8px] uppercase font-black tracking-[0.5em]">
            <span>Est. 2024</span>
            <span>Ref: 0101-XCVI</span>
          </div>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex items-center justify-center p-8 bg-[#050505]">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm space-y-12"
        >
          <div className="space-y-4">
            <h1 className="text-6xl font-black italic tracking-tighter uppercase">Access</h1>
            <p className="text-white/30 font-mono text-[10px] uppercase tracking-widest font-black italic">// Identity verification required for administrative privileges.</p>
          </div>

          <div className="space-y-6">
            <button 
              onClick={handleLogin}
              className="group w-full flex items-center justify-between p-1 border border-white/10 rounded-full hover:border-white transition-all duration-500 bg-white/5 active:scale-[0.98]"
            >
              <div className="flex items-center px-8 py-4 space-x-6">
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 invert" />
                <span className="text-xs font-black uppercase tracking-widest">Connect with Google</span>
              </div>
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-black transition-transform group-hover:scale-90 duration-500">
                <ArrowRight className="w-5 h-5" />
              </div>
            </button>
            <p className="text-center text-[8px] text-white/20 font-mono italic uppercase tracking-widest">
              Secured by Google Identity Services & Firebase Shield.
            </p>
          </div>

          <div className="pt-12 grid grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
              <p className="text-[8px] font-black font-mono text-white/20 uppercase mb-1 tracking-widest">Environment</p>
              <p className="text-xs font-black text-green-400 italic uppercase">Operational_S1</p>
            </div>
            <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
              <p className="text-[8px] font-black font-mono text-white/20 uppercase mb-1 tracking-widest">Encryption</p>
              <p className="text-xs font-black text-white italic tracking-tighter">AES-256-GCM</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
