import { useState, useEffect } from 'react';

export default function EmployeeDetailView({ employee, onBack }) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [dbHours, setDbHours] = useState(0);
  const [loading, setLoading] = useState(false);

  const day = new Date(selectedDate).getDay();
  const isHoliday = day === 0 || day === 6;
  const displayHours = isHoliday ? 0 : dbHours;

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
    if (isHoliday) {
      setDbHours(0);
      return;
    }

    let isMounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:5001/api/admin/attendance/${employee.emp_id}?date=${selectedDate}`);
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
  }, [selectedDate, employee.emp_id, isHoliday]);

  return (
    <div className="p-8 bg-slate-50 h-full animate-in fade-in duration-500 text-left">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={onBack} 
          className="bg-white border border-slate-200 px-4 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-slate-100 transition-all shadow-sm active:scale-95"
        >
          ← Back to List
        </button>
        <div className="text-right">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest border-r-4 border-slate-800 pr-3">
            {employee.name}
          </h2>
          <span className="text-[10px] text-slate-400 font-mono tracking-tighter">EMPLOYEE ID: #{employee.emp_id}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block">Select Progress Date</label>
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-slate-400 outline-none transition-all cursor-pointer"
          />
        </div>

        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center text-center">
          <p className={`text-[10px] font-bold uppercase tracking-widest mb-4 ${isHoliday ? 'text-rose-500' : 'text-slate-400'}`}>
            {isHoliday ? 'OFFICIAL HOLIDAY' : 'TOTAL WORK DURATION'}
          </p>
          
          <div className="text-2xl font-black text-slate-800 tracking-tight leading-tight">
            {loading ? (
              <span className="animate-pulse text-slate-200 italic">Calculating...</span>
            ) : (
              formatTime(displayHours)
            )}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2">
             <span className={`w-2 h-2 rounded-full ${isHoliday ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
             <p className="text-[10px] font-bold text-slate-400 uppercase">
                {isHoliday ? 'No Records Found' : `Logged for ${selectedDate}`}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}