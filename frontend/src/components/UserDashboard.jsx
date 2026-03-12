import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, Navigation, Users, MapPin, Search } from 'lucide-react';
import Map from './Map';

const UserDashboard = () => {
    const [dangerData, setDangerData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDangerIndex = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/danger-index');
                setDangerData(res.data);
            } catch (err) {
                console.error("Error fetching danger index", err);
            } finally {
                setLoading(false);
            }
        };
        fetchDangerIndex();
    }, []);

    return (
        <div className="animate-fade-in">
            <header className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-500 rounded-xl shadow-indigo-500/20 shadow-lg">
                        <Shield size={32} className="text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">SHEild <span className="text-indigo-400">AI</span></h1>
                        <p className="text-text-dim text-xs">Personal Safety Companion</p>
                    </div>
                </div>
                <div className="flex gap-4">
                    <button className="btn btn-primary" onClick={() => alert("SOS Triggered! Location shared with emergency contacts.")}>
                        <AlertTriangle size={20} />
                        SOS Help
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="glass-card p-6 border-b-4 border-indigo-500">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-semibold flex items-center gap-2">
                                <Navigation size={24} className="text-indigo-400" />
                                Secure Navigation
                            </h2>
                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-indigo-400 transition-colors" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search safe destination..."
                                    className="bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-indigo-500 w-64 transition-all"
                                />
                            </div>
                        </div>
                        <Map />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="glass-card p-5 bg-gradient-to-br from-indigo-500/10 to-transparent">
                            <h3 className="text-sm font-medium text-text-dim mb-1">Route Status</h3>
                            <p className="text-lg font-bold text-green-400">Optimal Safety</p>
                        </div>
                        <div className="glass-card p-5">
                            <h3 className="text-sm font-medium text-text-dim mb-1">Active Monitors</h3>
                            <p className="text-lg font-bold">3 Contacts</p>
                        </div>
                        <div className="glass-card p-5">
                            <h3 className="text-sm font-medium text-text-dim mb-1">Last Sync</h3>
                            <p className="text-lg font-bold">2 mins ago</p>
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="glass-card p-6">
                        <h3 className="text-lg font-semibold mb-6">District Insights</h3>
                        {loading ? (
                            <div className="flex justify-center py-8"><div className="animate-spin h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full"></div></div>
                        ) : (
                            <div className="space-y-4">
                                {dangerData.map((district, idx) => (
                                    <motion.div
                                        key={district.name}
                                        initial={{ opacity: 0, x: 10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.1 }}
                                        className="p-3 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 transition-colors"
                                    >
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm font-medium">{district.name}</span>
                                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full badge-${district.riskCategory.toLowerCase().replace(' ', '-')}`}>
                                                {district.riskCategory}
                                            </span>
                                        </div>
                                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                            <div className="h-full bg-indigo-500" style={{ width: `${district.dangerIndex}%` }}></div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="glass-card p-6 bg-indigo-500/5 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                            <Shield size={80} />
                        </div>
                        <h3 className="font-bold text-indigo-400 mb-2">AI Safety Recommendation</h3>
                        <p className="text-sm text-text-dim leading-relaxed">
                            Based on your current trajectory, we recommend avoiding the East Industrial Bypass after 9:00 PM. High crime density flagged by historical ML analysis.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserDashboard;
