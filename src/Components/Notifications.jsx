import React from 'react';

export default function Notification({ 
  notifications = [], 
  onDismissAll, 
  setActiveTab 
}) {
  
  const handleClearUI = (e) => {
    e.stopPropagation();
    if (typeof onDismissAll === 'function') {
      onDismissAll(); // This triggers the clear logic in the Navbar
    }
  };

  const handleItemClick = () => {
    if (typeof setActiveTab === 'function') {
      setActiveTab('documents');
    }
  };

  return (
    <div className="w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-left">
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
        <h1 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
          Notifications
        </h1>
        {notifications.length > 0 && (
          <button 
            onClick={handleClearUI}
            className="text-[9px] font-bold text-slate-400 uppercase hover:text-rose-500 transition-colors outline-none"
          >
            Clear All
          </button>
        )}
      </div>
      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="p-10 text-center text-slate-300 uppercase text-[10px] font-bold italic">
            No new alerts
          </div>
        ) : (
          notifications.map((n) => (
            <div 
              key={n.id} 
              onClick={handleItemClick}
              className="p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer transition-all active:bg-slate-100"
            >
              <div className="flex gap-3">
                <div className="h-2 w-2 mt-1 rounded-full bg-rose-500 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold text-slate-800">{n.title}</p>
                  <p className="text-[10px] text-slate-500 leading-tight">{n.message}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}