import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {

  const [email, setEmail] = useState(''); 
  const [password, setPassword] = useState(''); 
  const navigate = useNavigate();

    // OTP validation || OTP login 
    const [otp , setOtp ] = useState('');
    const [method , setMethod] = useState('password');
    const [step , setStep] = useState(1);

 
    const handleLogin = async (e) => {
    e.preventDefault();
    
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanOtp = otp.trim();

    try {
      let url , body;
         
      if(method === 'password'){
        url = 'http://localhost:5001/api/login';
        body = {email: cleanEmail , password:cleanPassword};
      }
      else if(step === 1){
        url = 'http://localhost:5001/api/send-otp'
        body = {email: cleanEmail};
      }
      else{
        url = 'http://localhost:5001/api/login-otp';
        body = {email:cleanEmail , otp: cleanOtp};
      }

        const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      if (data.success) {
      if (method === 'otp' && step === 1) {
      setStep(2);
      alert(`OTP has been Sent to ${cleanEmail}. Check your Mail.`);
      } 
      else {
      localStorage.setItem('user', JSON.stringify(data.user));
      data.user.role === 'admin' ? navigate('/admin') : navigate('/employee');
      }
    } else {
      alert(data.message || "Invalid Credentials");
        }
    } catch (err) {
      console.log(err)
      alert("Server error. Is Database.js running?");
    }
  };
const toggleRecovery = () => {
    setMethod('otp');
    setStep(1); 
};
  return (
    <div className="min-h-screen bg-slate-500 scale-130 flex items-center justify-center p-4">
      <form onSubmit={handleLogin} className="max-w-sm w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        
        <h2 className={'text-xl font-bold text-center mb-8 uppercase tracking-tight text-slate-800'}>
          {method === 'otp' ? 'LOGIN WITH OTP' : 'CRM Login'}
        </h2>

        <div className="space-y-4">
          {step === 1 && (
            <input 
              type="email" placeholder="Email" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-slate-400 text-sm" 
              value={email} onChange={(e) => setEmail(e.target.value)} required 
            />
          )}

          {method === 'password' && (
            <>
              <input 
                type="password" placeholder="Password"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-slate-400 text-sm"
                value={password} onChange={(e) => setPassword(e.target.value)} required
              />
              <div className="flex justify-end">
                <button type="button" onClick={toggleRecovery} className="text-[10px] font-bold text-slate-800  hover:text-rose-500 ">Forgot Password?</button>
              </div>
            </>
          )}

          {method === 'otp' && step === 2 && (
            <input 
              type="text" placeholder="Enter OTP " maxLength="6"
              className="w-full px-4 py-2 bg-slate-50 border border-black rounded-lg outline-none text-center text-lg tracking-widest font-bold"
              value={otp} onChange={(e) => setOtp(e.target.value)} required
            />
          )}

          <button className={'w-full text-white py-2 rounded-lg font-bold transition-all uppercase text-xs tracking-widest bg-slate-800 hover:bg-slate-900'}>
            {method === 'password' ? 'Sign In' : (step === 1 ? 'Send Code' : 'Verify OTP')}
          </button>
          
          {method === 'otp' && (
          <button type="button" onClick={() => { setMethod('password'); setStep(1); }} 
          className="w-full text-white py-2 rounded-lg font-bold transition-all uppercase text-xs tracking-widest bg-slate-800 hover:bg-slate-900">← Back to Login</button>)}
        </div>
      </form>
    </div>
  );
}