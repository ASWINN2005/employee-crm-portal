import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Bell } from 'lucide-react';
import Notification from '../Components/Notifications'; 

const Navbar = ({ role, name, notifications = [], setActiveTab }) => {
  const navigate = useNavigate();
  const [showNotify, setShowNotify] = useState(false);
  
  const [dismissedCount, setDismissedCount] = useState(0);
  const isDismissed = notifications.length > 0 && notifications.length === dismissedCount;
  const visibleNotifications = isDismissed ? [] : notifications;

  return (
    <nav className="bg-slate-700 border-b border-white px-6 py-3 flex justify-between items-center relative z-100">
      <div className="flex items-center gap-3">
        <span className="font-black text-white text-xl tracking-tighter">CRM</span>
        <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-blue-600 font-bold rounded uppercase tracking-widest">
          {role}
        </span>
      </div>
      
      <div className="flex items-center gap-6">
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          {name}
        </span>

        <div className="relative">
          <button 
            onClick={() => setShowNotify(!showNotify)} 
            className="relative p-2 text-slate-300 hover:text-white transition-colors outline-none"
          >
            <Bell size={18} />
            {visibleNotifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-rose-500 rounded-full border border-slate-700"></span>
            )}
          </button>
          
          {showNotify && (
            <div className="absolute right-0 mt-2">
              <Notification 
                notifications={visibleNotifications} 
                setActiveTab={(tab) => {
                  if (typeof setActiveTab === 'function') {
                    setActiveTab(tab);
                  }
                  setShowNotify(false);
                }}
                onDismissAll={() => {
                  // Set dismissedCount to current length to hide them
                  setDismissedCount(notifications.length);
                  setShowNotify(false);
                }} 
              />
            </div>
          )}
        </div>

        <button 
          onClick={() => {
            localStorage.removeItem('user');
            navigate('/');
          }} 
          className="flex items-center gap-2 text-rose-400 hover:text-white transition-all text-xs font-bold"
        >
          <LogOut size={14} /> LOGOUT
        </button>
      </div>
    </nav>
  );
};

export default Navbar;