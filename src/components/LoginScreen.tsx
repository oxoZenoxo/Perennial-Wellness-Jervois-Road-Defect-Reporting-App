/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, ClipboardList, Phone, User, Building } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (name: string, contact: string) => void;
  savedName?: string;
  savedContact?: string;
}

export function LoginScreen({ onLogin, savedName = '', savedContact = '' }: LoginScreenProps) {
  const [name, setName] = useState(savedName);
  const [contact, setContact] = useState(savedContact);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!contact.trim()) {
      setError('Please enter your contact number.');
      return;
    }
    setError('');
    onLogin(name.trim(), contact.trim());
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-sm border border-gray-200 overflow-hidden transform transition-all duration-300">
        {/* Decorative Top Branding Bar resembling header logo */}
        <div className="bg-[#0F6E56] p-8 text-white text-center flex flex-col items-center justify-center relative select-none">
          <div className="absolute top-0 left-0 w-full h-full bg-linear-to-b from-black/10 to-transparent pointer-events-none" />
          <div className="w-12 h-12 bg-[#EF9F27] rounded-xl flex items-center justify-center font-black text-white text-2xl shadow-md border border-white/10 mb-3">
            P
          </div>
          <h2 className="text-[9px] font-bold tracking-widest text-[#EF9F27] uppercase mb-1">
            Singapore Assisted Living
          </h2>
          <h1 className="text-lg font-black tracking-tight leading-none">
            Perennial Wellness (Jervois Road)
          </h1>
          <p className="text-xs opacity-80 mt-1 uppercase tracking-widest font-mono">
            Defect Reporting System
          </p>
        </div>

        {/* Login Form Body */}
        <div className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-2xl text-xs font-semibold border border-red-100 flex items-center gap-1.5">
                <span>⚠️ {error}</span>
              </div>
            )}

            <div>
              <label htmlFor="userId" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 select-none">
                Your Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="userId"
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6E56]/20 transition-all font-sans"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contactId" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 select-none">
                Contact Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="contactId"
                  type="text"
                  required
                  placeholder="e.g. +65 9123 4567"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6E56]/20 transition-all font-sans"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                id="submitLogin"
                className="w-full py-4 bg-[#0F6E56] hover:bg-[#138568] text-white font-bold rounded-2xl shadow-lg shadow-[#0F6E56]/30 transition-all cursor-pointer text-center text-sm uppercase tracking-wider"
              >
                Start Reporting
              </button>
            </div>
          </form>
        </div>

        {/* Info Banner */}
        <div className="p-4 bg-gray-50 border-t border-gray-150 flex items-center gap-3 justify-center text-[10px] text-gray-400 font-mono font-bold uppercase tracking-wider">
          <Building className="w-3.5 h-3.5 text-emerald-800" />
          <span>Operations & Maintenance Portal</span>
        </div>
      </div>
    </div>
  );
}
