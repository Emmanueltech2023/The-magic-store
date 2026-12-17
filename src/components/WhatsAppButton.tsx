"use client";

import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export const WhatsAppButton = () => {
  const { pathname } = useLocation();
  const isProductPage = pathname.startsWith('/product/');
  const [isBusinessHours, setIsBusinessHours] = useState(false);

  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      // Adjusting for Lagos time (The Magic Store's primary market)
      const lagosTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        hour: 'numeric',
        hour12: false,
      }).format(now);

      const hour = parseInt(lagosTime);
      // Online between 8 AM and 6 PM
      setIsBusinessHours(hour >= 8 && hour < 18);
    };

    checkTime();
    const interval = setInterval(checkTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const whatsappNumber = "2349052145715"; 
  const message = encodeURIComponent("Hi! I'm browsing The Magic Store and have a question.");
  const link = `https://wa.me/${whatsappNumber}?text=${message}`;

  return (
    <div className={`fixed bottom-2 right-6 z-[9999] flex-col items-end ${isProductPage ? 'hidden lg:flex' : 'flex'}`}>
      <motion.a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`relative group flex items-center justify-center w-14 h-14 md:w-16 md:h-16 bg-[#25D366] text-white rounded-full shadow-[0_10px_25px_-5px_rgba(37,211,102,0.4)] transition-all ${
          !isBusinessHours ? 'grayscale-[0.2] opacity-90' : ''
        }`}
      >
        {/* Animated Background Ring (Pulse) */}
        {isBusinessHours && (
          <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-40"></span>
        )}

        {/* Tooltip */}
        <span className="absolute right-20 bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider px-4 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap translate-x-4 group-hover:translate-x-0 shadow-xl">
          {isBusinessHours ? 'Online: Chat with us' : 'Away: Leave a message'}
        </span>

        {/* Official WhatsApp SVG Icon */}
        <svg 
          viewBox="0 0 24 24" 
          className="w-7 h-7 md:w-8 md:h-8 fill-white relative z-10" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.72.938 3.659 1.435 5.63 1.436h.006c6.558 0 11.894-5.335 11.897-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>

        {/* Status Indicator Dot */}
        <span className={`absolute top-0 right-0 w-4 h-4 rounded-full border-2 border-white z-20 ${
          isBusinessHours ? 'bg-green-400' : 'bg-orange-400'
        }`}></span>
      </motion.a>
    </div>
  );
};