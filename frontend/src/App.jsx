import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import UserDashboard from './components/UserDashboard';
import PoliceDashboard from './components/PoliceDashboard';
import AdminDashboard from './components/AdminDashboard';
import { User, ShieldAlert, Settings } from 'lucide-react';


const App = () => {
  return (
    <Router>
      <div className="min-h-screen">
        {/* Navigation Bar */}
        <nav className="glass-card sticky top-4 left-0 right-0 mx-4 md:mx-8 z-50 flex items-center justify-between px-6 py-4 mb-8">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></div>
              <span className="font-black text-lg tracking-tighter">SHEild <span className="text-indigo-400">CORE</span></span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-xs font-bold uppercase tracking-widest text-text-dim hover:text-indigo-400 transition-colors flex items-center gap-2">
                <User size={14} /> User
              </Link>
              <Link to="/police" className="text-xs font-bold uppercase tracking-widest text-text-dim hover:text-red-400 transition-colors flex items-center gap-2">
                <ShieldAlert size={14} /> Police
              </Link>
              <Link to="/admin" className="text-xs font-bold uppercase tracking-widest text-text-dim hover:text-indigo-400 transition-colors flex items-center gap-2">
                <Settings size={14} /> Admin
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px] bg-white/5 px-3 py-1 rounded-full text-text-dim font-mono">v1.0.4-beta</span>
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 border border-white/20"></div>
          </div>
        </nav>

        <div className="px-4 md:px-8 pb-12">
          <Routes>
            <Route path="/" element={<UserDashboard />} />
            <Route path="/police" element={<PoliceDashboard />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </div>

        {/* Footer Navigation (Mobile Only) */}
        <div className="md:hidden fixed bottom-4 left-4 right-4 glass-card p-4 flex justify-around items-center z-50">
          <Link to="/" className="text-indigo-400"><User size={24} /></Link>
          <Link to="/police" className="text-red-400"><ShieldAlert size={24} /></Link>
          <Link to="/admin" className="text-white"><Settings size={24} /></Link>
        </div>
      </div>
    </Router>
  );
};

export default App;
