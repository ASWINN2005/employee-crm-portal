import { useState, useEffect } from 'react';
import EmployeeDetailView from '../ShowData/EmployeeDetailView'; 

export default function EmployeeProgress() {
  // 1. ALL HOOKS MUST BE AT THE TOP
  const [employees, setEmployees] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState(null);

  useEffect(() => {
    fetch('http://localhost:5001/api/admin/employees') 
      .then(res => res.json())
      .then(data => setEmployees(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error:", err));
  }, []);

  // 2. EARLY RETURNS MUST BE AFTER ALL HOOKS
  if (selectedEmp) {
    return (
      <EmployeeDetailView 
        employee={selectedEmp} 
        onBack={() => setSelectedEmp(null)} 
      />
    );
  }

  // 3. MAIN JSX RETURN
  return (
    <div className="p-8 bg-slate-50 h-full overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-[15px] uppercase font-bold text-black">
            <tr>
              <th className="px-6 py-5">Employee</th>
              <th className="px-6 py-5">Emp ID</th>
              <th className="px-6 py-5">Role</th>
              <th className="px-6 py-5 text-center">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {employees.length === 0 ? (
               <tr>
                  <td colSpan="4" className="p-10 text-center text-slate-400 text-xs uppercase font-bold italic">
                      No Data Found
                  </td>
               </tr>
            ) : (
              employees.map(e => (
                <tr key={e.emp_id} className="hover:bg-slate-50/50 transition-colors">                    
                  <td className="px-6 py-4">
                      <div className="font-bold text-slate-800">{e.name}</div>
                      <div className="text-[10px] font-normal text-slate-400">{e.email}</div>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-500 text-xs">
                      #{e.emp_id}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded text-[10px] font-bold uppercase">
                      {e.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button 
                      onClick={() => setSelectedEmp(e)} 
                      className="bg-slate-800 text-white text-[10px] font-bold uppercase px-4 py-2 rounded-lg hover:bg-slate-900 transition-all shadow-sm active:scale-95"
                    >
                      See Progress
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}