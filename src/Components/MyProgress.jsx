import { useState, useEffect } from 'react';

export default function MyProgress({ user }) {
  
  const getTodayStr = () => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - (offset * 60 * 1000));
    return localToday.toISOString().split('T')[0];
  };

  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [dbHours, setDbHours] = useState(0);
  const [loading, setLoading] = useState(false);

  const formatTime = (decimalHours) => {
    const total = parseFloat(decimalHours);
    if (isNaN(total) || total <= 0) return "0 hour 0 minutes 0 seconds";
    const totalSeconds = Math.round(total * 3600);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h} hour ${m} minutes ${s} seconds`;
  };

  useEffect(() => {
    if (!user?.emp_id) return;
    let isMounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:5001/api/admin/attendance/${user.emp_id}?date=${selectedDate}`);
        const data = await res.json();
        if (isMounted) setDbHours(data.total_hours || 0);
      } catch (err) {
        console.error("Fetch error:", err);
        if (isMounted) setDbHours(0);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [selectedDate, user?.emp_id]); 

  return (
    <div className="p-8 bg-slate-50 h-full animate-in fade-in duration-500 text-left">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block">Select Progress Date</label>
          <div className="relative group cursor-pointer">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-slate-800">
            </div>

            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-slate-800 focus:bg-white outline-none transition-all cursor-pointer appearance-none block"
              style={{ minHeight: '60px' }} 
            />
          </div>
        </div>
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest mb-4 text-slate-400"> TOTAL WORK DURATION</p>
          <div className="text-2xl font-black text-slate-800 tracking-tight leading-tight">
            {loading ? (
              <span className="animate-pulse text-slate-200 italic">Calculating...</span>
            ) : (
              formatTime(dbHours)
            )}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2">
             <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
             <p className="text-[10px] font-bold text-slate-400 uppercase">
                {selectedDate === getTodayStr() ? "Today's Status" : `Logged for ${selectedDate}`}
             </p>
          </div>
        </div>

      </div>
    </div>
  );
}