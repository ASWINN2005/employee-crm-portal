// import { useState, useEffect, useCallback } from 'react';
// import { useNavigate } from 'react-router-dom';
// import Navbar from '../Components/Navbar';
// import ChatSystem  from '../Components/ChatSystem';
// import MyProgress from '../Components/MyProgress';
// import Documents from '../Components/Documents'; // Added this


// export default function EmployeePage() {
//   const navigate = useNavigate();
//   const [user] = useState(() => {
//     const saved = localStorage.getItem('user');
//     return saved ? JSON.parse(saved) : null;
//   });
//   const [activeTab, setActiveTab] = useState('dashboard');
//   const [leaves, setLeaves] = useState([]);
//   const [attendance, setAttendance] = useState(null);
//   const [timer, setTimer] = useState("00:00:00");
//   const [isWorking, setIsWorking] = useState(false);
//   const [leaveForm, setLeaveForm] = useState({ start: '', end: '', reason: '' });
//   const [unreadDocs, setUnreadDocs] = useState(0); // Add this with your other states
//   const [notifications, setNotifications] = useState([]);

// const fetchNotifications = useCallback(async () => {
//   if (!user?.emp_id) return;
//   try {
//     const res = await fetch(`http://localhost:5001/api/notifications/${user.emp_id}`);
//     if (res.ok) {
//       const data = await res.json();
//       setNotifications(data);
//     }
//   } catch (err) { 
//     console.error("Notification Error:", err); 
//   }
// }, [user]);

// useEffect(() => {
//   let isMounted = true;

//   // Fix: Move the initial call into an async wrapper
//   const init = async () => {
//     if (isMounted) await fetchNotifications();
//   };
  
//   init();

//   const interval = setInterval(() => {
//     if (isMounted) fetchNotifications();
//   }, 30000);

//   return () => {
//     isMounted = false;
//     clearInterval(interval);
//   };
// }, [fetchNotifications]);




//   const updateTimerDisplay = useCallback((bankedHours, currentSessionMillis = 0) => {
//     const bankedMillis = Math.round((parseFloat(bankedHours) || 0) * 3600000);
//     const totalMillis = bankedMillis + currentSessionMillis;
//     const h = Math.floor(totalMillis / 3600000);
//     const m = Math.floor((totalMillis % 3600000) / 60000);
//     const s = Math.floor((totalMillis % 60000) / 1000);
//     setTimer(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
//   }, []);

//   const fetchData = useCallback(async () => {
//     if (!user) return;
//     try {
//       const [lRes, aRes , dRes] = await Promise.all([
//         fetch(`http://localhost:5001/api/leaves/${user.emp_id}`),
//         fetch(`http://localhost:5001/api/attendance/status/${user.emp_id}`),
//         fetch(`http://localhost:5001/api/documents/employee/${user.emp_id}`) 
//       ]);
//       const lData = await lRes.json();
//       const aData = await aRes.json();
//       const dData = await dRes.json(); 
//       setLeaves(lData);
//       setAttendance(aData);
//       setUnreadDocs(dData.unreadCount || 0);
//       if (aData) {
//         const working = aData.tap_in && !aData.tap_out;
//         setIsWorking(working);
//         updateTimerDisplay(aData.total_time_worked, 0);
//       } else {
//         setIsWorking(false);
//         setTimer("00:00:00");
//       }
//     } catch (err) { console.error(err); }
//   }, [user, updateTimerDisplay]);

//   useEffect(() => {
//     const init = async () => {
//       if (!user) navigate('/'); else await fetchData();
//     };
//     init();
//   }, [user, navigate, fetchData]);

//   useEffect(() => {
//     let interval;
//     if (isWorking && attendance?.tap_in) {
//       interval = setInterval(() => {
//         const currentSession = new Date().getTime() - new Date(attendance.tap_in).getTime();
//         updateTimerDisplay(attendance.total_time_worked, currentSession);
//       }, 1000);
//     }
//     return () => clearInterval(interval);
//   }, [isWorking, attendance, updateTimerDisplay]);

//   const handleTap = async (type) => {
//     try {
//       const res = await fetch('http://localhost:5001/api/attendance/tap', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ emp_id: user.emp_id, type })
//       });
//       if (res.ok) await fetchData();
//     } catch (err) { console.error(err); }
//   };

//   const handleLeaveSubmit = async (e) => {
//     e.preventDefault();
//     const payload = {
//       emp_id: user.emp_id,
//       start_date: leaveForm.start,
//       end_date: leaveForm.end,
//       reason: leaveForm.reason
//     };

//     try {
//       const res = await fetch('http://localhost:5001/api/leaves/apply', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(payload)
//       });
//       if (res.ok) {
//         alert("Request Sent");
//         setLeaveForm({ start: '', end: '', reason: '' });
//         fetchData();
//       } else {
//         const errData = await res.json();
//         alert(errData.error || "Failed to send request");
//       }
//     } catch (err) { console.error(err); }
//   };

//   if (!user) return null;

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
//       <Navbar role="Employee" name={user.name} notifications={notifications} />
//       <div className="flex flex-1">
//         <aside className="w-64 bg-white border-r border-slate-200 p-6 space-y-2">
//           <div className="mb-6 px-4 text-left">
//             <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Profile</h3>
//             <p className="font-bold text-slate-800 text-lg mt-1">{user.name}</p>
//             <p className="text-xs text-slate-500">{user.role}</p>
//           </div>
//           <button onClick={() => setActiveTab('dashboard')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'dashboard' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Dashboard</button>
//           <button onClick={() => setActiveTab('leaves')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'leaves' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>My Leaves</button>
//           <button onClick={() => setActiveTab('chat')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'chat' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Messages</button>
//           <button onClick={() => setActiveTab('MyProgress')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'MyProgress' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>My Progress</button>
//           <button onClick={() => setActiveTab('documents')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg flex justify-between items-center transition-all ${activeTab === 'documents' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
//           <span>Documents</span>{unreadDocs > 0 && (<span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[9px] text-white ring-2 ring-white animate-pulse">{unreadDocs}</span>)}</button>
//         </aside>

//         <main className="flex-1 p-8">
//           <header className="mb-8 text-left">
//             <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">{
//             activeTab === 'dashboard' ? 'Overview' : 
//             activeTab === 'leaves' ? 'Leaves' : 
//             activeTab === 'chat' ? 'Inbox' : 
//             activeTab === 'documents' ? 'Company Policies' : 'My Progress'
//             }</h1>      
//           </header>
//           {activeTab === 'dashboard' && (
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
//               <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
//                 <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Total Work Today</h2>
//                 <div className="text-5xl font-mono font-bold text-slate-800 mb-6 tracking-tight tabular-nums">{timer}</div>
//                 <div className="flex gap-3 justify-center">
//                   <button onClick={() => handleTap('in')} disabled={isWorking} className={`px-5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${isWorking ? 'bg-slate-100 text-slate-300' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'}`}>Tap In</button>
//                   <button onClick={() => handleTap('out')} disabled={!isWorking} className={`px-5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${!isWorking ? 'bg-slate-100 text-slate-300' : 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'}`}>Tap Out</button>
//                 </div>
//               </div>
//               <div className="space-y-4">
//                 <div className="bg-white  p-6 rounded-2xl text-white shadow-md text-left">
//                    <p className="text-[10px] font-bold text-black opacity-60 uppercase tracking-widest">Leave Balance</p>
//                    <p className="text-4xl  text-black font-bold mt-2">{user.leave_balance} <span className="text-sm font-normal opacity-60">days</span></p>
//                 </div>
//                 <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-left">
//                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Leaves Taken</p>
//                    <p className="text-4xl font-bold text-rose-500 mt-2">{user.total_leaves}</p>
//                 </div>
//               </div>
//             </div>
//           )}
//           {activeTab === 'leaves' && (
//             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
//               <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit">
//                 <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6 text-left">New Request</h3>
//                 <form onSubmit={handleLeaveSubmit} className="space-y-4 text-left">
//                   <div><label className="text-[10px] font-bold text-slate-400 uppercase">Start</label><input type="date" required value={leaveForm.start} onChange={e => setLeaveForm({...leaveForm, start: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm" /></div>
//                   <div><label className="text-[10px] font-bold text-slate-400 uppercase">End</label><input type="date" required value={leaveForm.end} onChange={e => setLeaveForm({...leaveForm, end: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm" /></div>
//                   <div><label className="text-[10px] font-bold text-slate-400 uppercase">Reason</label><textarea required rows="3" value={leaveForm.reason} onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm resize-none"></textarea></div>
//                   <button type="submit" className="w-full bg-slate-800 text-white py-3 rounded-lg text-[10px] font-bold uppercase tracking-widest">Submit</button>
//                 </form>
//               </div>
//               <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
//                 <table className="w-full text-left text-sm">
//                   <thead className="bg-slate-50 border-b border-slate-200"><tr><th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase">Dates</th><th className="px-6 py-4 text-right text-[10px] font-bold text-slate-400 uppercase">Status</th></tr></thead>
//                   <tbody className="divide-y divide-slate-100">
//                     {leaves.map(l => (
//                       <tr key={l.id} className="hover:bg-slate-50/50 transition-colors"><td className="px-6 py-4 text-left"><p className="font-bold text-slate-800">{new Date(l.start_date).toLocaleDateString()} - {new Date(l.end_date).toLocaleDateString()}</p><p className="text-xs text-slate-400 italic">"{l.reason}"</p></td>
//                       <td className="px-6 py-4 text-right"><span className={`px-2 py-1 rounded-md text-[9px] font-bold uppercase ${l.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : l.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>{l.status}</span></td></tr>
//                     ))}
//                     {leaves.length === 0 && <tr><td colSpan="2" className="px-6 py-10 text-center text-slate-400 text-xs italic">No leave history found</td></tr>}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           )}
//           {activeTab === 'chat' && (<ChatSystem currentUser={user} />)}
//           {activeTab === 'MyProgress' && <MyProgress user={user} />}
//           {activeTab === 'documents' && <Documents user={user} />}
//         </main>
//       </div>
//     </div>
//   );
// }

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import ChatSystem  from '../Components/ChatSystem';
import MyProgress from '../Components/MyProgress';
import Documents from '../Components/Documents';

export default function EmployeePage() {
  const navigate = useNavigate();
  
  const [user] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [leaves, setLeaves] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [timer, setTimer] = useState("00:00:00");
  const [isWorking, setIsWorking] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ start: '', end: '', reason: '' });
  const [notifications, setNotifications] = useState([]);

  const updateTimerDisplay = useCallback((bankedHours, currentSessionMillis = 0) => {
    const bankedMillis = Math.round((parseFloat(bankedHours) || 0) * 3600000);
    const totalMillis = bankedMillis + currentSessionMillis;
    const h = Math.floor(totalMillis / 3600000);
    const m = Math.floor((totalMillis % 3600000) / 60000);
    const s = Math.floor((totalMillis % 60000) / 1000);
    setTimer(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
  }, []);

  const fetchData = useCallback(async () => {
    if (!user?.emp_id) return;
    try {
      const [lRes, aRes, nRes] = await Promise.all([
        fetch(`http://localhost:5001/api/leaves/${user.emp_id}`),
        fetch(`http://localhost:5001/api/attendance/status/${user.emp_id}`),
        fetch(`http://localhost:5001/api/notifications/${user.emp_id}`)
      ]);

      const lData = await lRes.json();
      const aData = await aRes.json();
      const nData = await nRes.json();

      setLeaves(lData);
      setAttendance(aData);
      setNotifications(nData);

      if (aData) {
        const working = aData.tap_in && !aData.tap_out;
        setIsWorking(working);
        updateTimerDisplay(aData.total_time_worked, 0);
      } else {
        setIsWorking(false);
        setTimer("00:00:00");
      }
    } catch (err) {
      console.error("Data Sync Error:", err);
    }
  }, [user, updateTimerDisplay]);

  useEffect(() => {
    let isMounted = true;

    if (!user) {
      navigate('/');
      return;
    }

    const init = async () => {
      if (isMounted) await fetchData();
    };
    init();

    const interval = setInterval(() => {
      if (isMounted) fetchData();
    }, 10000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user, navigate, fetchData]);

  useEffect(() => {
    let interval;
    if (isWorking && attendance?.tap_in) {
      interval = setInterval(() => {
        const currentSession = new Date().getTime() - new Date(attendance.tap_in).getTime();
        updateTimerDisplay(attendance.total_time_worked, currentSession);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isWorking, attendance, updateTimerDisplay]);

  const handleTap = async (type) => {
    try {
      const res = await fetch('http://localhost:5001/api/attendance/tap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emp_id: user.emp_id, type })
      });
      if (res.ok) await fetchData();
    } catch (err) { console.error(err); }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5001/api/leaves/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emp_id: user.emp_id,
          start_date: leaveForm.start,
          end_date: leaveForm.end,
          reason: leaveForm.reason
        })
      });
      if (res.ok) {
        alert("Request Sent");
        setLeaveForm({ start: '', end: '', reason: '' });
        fetchData();
      }
    } catch (err) { console.error(err); }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <Navbar role="Employee" name={user.name} notifications={notifications} empId={user.emp_id}onNotificationUpdate={fetchData} setActiveTab={setActiveTab}/>
      
      <div className="flex flex-1">
        <aside className="w-64 bg-white border-r border-slate-200 p-6 space-y-2 text-left">
          <div className="mb-6 px-4">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Profile</h3>
            <p className="font-bold text-slate-800 text-lg mt-1">{user.name}</p>
            <p className="text-xs text-slate-500 uppercase font-medium">{user.role}</p>
          </div>
          
          <button onClick={() => setActiveTab('dashboard')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Dashboard</button>
          <button onClick={() => setActiveTab('leaves')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg transition-all ${activeTab === 'leaves' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>My Leaves</button>
          <button onClick={() => setActiveTab('chat')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg transition-all ${activeTab === 'chat' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Messages</button>
          <button onClick={() => setActiveTab('MyProgress')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg transition-all ${activeTab === 'MyProgress' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>My Progress</button>
          
          <button onClick={() => setActiveTab('documents')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg flex justify-between items-center transition-all ${activeTab === 'documents' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
            <span>Documents</span>
            {notifications.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[9px] text-white">
                {notifications.length}
              </span>
            )}
          </button>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto">
          <header className="mb-8 text-left">
            <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">
              {activeTab === 'dashboard' ? 'Overview' : 
               activeTab === 'leaves' ? 'Leaves' : 
               activeTab === 'chat' ? 'Inbox' : 
               activeTab === 'documents' ? 'Company Policies' : 'My Progress'}
            </h1>      
          </header>

          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
                <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Total Work Today</h2>
                <div className="text-5xl font-mono font-bold text-slate-800 mb-6 tracking-tight tabular-nums">{timer}</div>
                <div className="flex gap-3 justify-center">
                  <button onClick={() => handleTap('in')} disabled={isWorking} className={`px-5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${isWorking ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'}`}>Tap In</button>
                  <button onClick={() => handleTap('out')} disabled={!isWorking} className={`px-5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${!isWorking ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'}`}>Tap Out</button>
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-slate-900 p-6 rounded-2xl text-white shadow-lg text-left">
                   <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest">Leave Balance</p>
                   <p className="text-4xl font-bold mt-2">{user.leave_balance} <span className="text-sm font-normal opacity-60 italic tracking-normal">days</span></p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-left">
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Leaves Taken</p>
                   <p className="text-4xl font-bold text-rose-500 mt-2">{user.total_leaves}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leaves' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6 text-left">New Request</h3>
                <form onSubmit={handleLeaveSubmit} className="space-y-4 text-left">
                  <div><label className="text-[10px] font-bold text-slate-400 uppercase">Start</label><input type="date" required value={leaveForm.start} onChange={e => setLeaveForm({...leaveForm, start: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm" /></div>
                  <div><label className="text-[10px] font-bold text-slate-400 uppercase">End</label><input type="date" required value={leaveForm.end} onChange={e => setLeaveForm({...leaveForm, end: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm" /></div>
                  <div><label className="text-[10px] font-bold text-slate-400 uppercase">Reason</label><textarea required rows="3" value={leaveForm.reason} onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm resize-none"></textarea></div>
                  <button type="submit" className="w-full bg-slate-800 text-white py-3 rounded-lg text-[10px] font-bold uppercase tracking-widest">Submit</button>
                </form>
              </div>
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr><th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase">Dates</th><th className="px-6 py-4 text-right text-[10px] font-bold text-slate-400 uppercase">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaves.map(l => (
                      <tr key={l.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-left">
                          <p className="font-bold text-slate-800">{new Date(l.start_date).toLocaleDateString()} - {new Date(l.end_date).toLocaleDateString()}</p>
                          <p className="text-xs text-slate-400 italic">"{l.reason}"</p>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={`px-2 py-1 rounded-md text-[9px] font-bold uppercase ${l.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : l.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                            {l.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {leaves.length === 0 && <tr><td colSpan="2" className="px-6 py-10 text-center text-slate-400 text-xs italic">No leave history found</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'chat' && <ChatSystem currentUser={user} />}
          {activeTab === 'MyProgress' && <MyProgress user={user} />}
          {activeTab === 'documents' && <Documents user={user} />}
        </main>
      </div>
    </div>
  );
}