import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { LayoutDashboard, BarChart3, Database, ShieldCheck, Settings, Download } from 'lucide-react';

const AdminDashboard = () => {
    const [stats, setStats] = useState({ totalCrimes: 0, districts: [] });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/danger-index');
                const total = res.data.reduce((acc, curr) => acc + curr.dangerIndex, 0);
                setStats({ totalCrimes: total.toFixed(0), districts: res.data });
            } catch (err) { console.error(err); }
        };
        fetchStats();
    }, []);

    return (
        <div className="animate-fade-in">
            <header className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-600 rounded-xl shadow-indigo-600/20 shadow-lg">
                        <LayoutDashboard size={32} className="text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Admin <span className="text-indigo-400">Central</span></h1>
                        <p className="text-text-dim text-xs">Command & Control Analytics</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button className="glass-card px-4 py-2 text-sm font-medium flex items-center gap-2 hover:bg-white/5">
                        <Download size={18} /> Export Data
                    </button>
                    <button className="btn btn-primary">
                        <Settings size={18} /> System Config
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {[
                    { label: "System Uptime", val: "99.98%", sub: "Last 30 days" },
                    { label: "Active Users", val: "12,402", sub: "+12% this week" },
                    { label: "ML Accuracy", val: "94.2%", sub: "Random Forest" },
                    { label: "Threat Index", val: stats.totalCrimes, sub: "Global Average" }
                ].map((card, i) => (
                    <div key={i} className="glass-card p-6">
                        <p className="text-sm text-text-dim mb-1">{card.label}</p>
                        <p className="text-3xl font-bold">{card.val}</p>
                        <p className="text-xs text-indigo-400 mt-2">{card.sub}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Analytics Table */}
                <div className="lg:col-span-2 glass-card p-6 overflow-hidden">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                            <BarChart3 size={20} className="text-indigo-400" />
                            District Performance Analysis
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 border-b border-white/10">
                                <tr>
                                    <th className="px-4 py-3 text-xs font-bold uppercase text-text-dim">District Name</th>
                                    <th className="px-4 py-3 text-xs font-bold uppercase text-text-dim">Danger Score</th>
                                    <th className="px-4 py-3 text-xs font-bold uppercase text-text-dim">Risk Level</th>
                                    <th className="px-4 py-3 text-xs font-bold uppercase text-text-dim">Last Updated</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {stats.districts.map((d, i) => (
                                    <tr key={i} className="hover:bg-white/5 transition-colors">
                                        <td className="px-4 py-4 font-medium">{d.name}</td>
                                        <td className="px-4 py-4">{d.dangerIndex}</td>
                                        <td className="px-4 py-4">
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full badge-${d.riskCategory.toLowerCase().replace(' ', '-')}`}>
                                                {d.riskCategory}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-xs text-text-dim">Just now</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* System Assets */}
                <div className="space-y-6">
                    <div className="glass-card p-6">
                        <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                            <Database size={20} className="text-indigo-400" />
                            Data Sources
                        </h3>
                        <div className="space-y-4">
                            {['TN Roadside Crime Dataset', 'NCRP Live Feed', 'PostGIS Geometry Objects'].map((source, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded bg-white/5">
                                    <span className="text-sm">{source}</span>
                                    <div className="h-2 w-2 rounded-full bg-green-500"></div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="glass-card p-6 border-l-4 border-indigo-600">
                        <div className="flex items-center gap-3 mb-4">
                            <ShieldCheck className="text-indigo-400" />
                            <h3 className="font-bold">Encryption Status</h3>
                        </div>
                        <p className="text-sm text-text-dim">
                            All spatial data is AES-256 encrypted at rest. PostgreSQL SSL/TLS enabled for transit.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
