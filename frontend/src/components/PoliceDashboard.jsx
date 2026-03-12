import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Shield, Radio, MapPin, Activity, Bell, Send } from 'lucide-react';
import Map from './Map';

const PoliceDashboard = () => {
    return (
        <div className="animate-fade-in">
            <header className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-500 rounded-xl shadow-red-500/20 shadow-lg">
                        <Radio size={32} className="text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Patrol <span className="text-red-400">Command</span></h1>
                        <p className="text-text-dim text-xs">Response & Monitoring Center</p>
                    </div>
                </div>
                <div className="flex gap-4">
                    <div className="glass-card px-4 py-2 flex items-center gap-2 border-red-500/30">
                        <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
                        <span className="text-xs font-semibold">Live Feed: District South</span>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Tactical Map */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="glass-card p-6 border-b-4 border-red-500">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-semibold flex items-center gap-2">
                                <MapPin size={24} className="text-red-400" />
                                Tactical Deployment Map
                            </h2>
                            <div className="flex gap-2">
                                <span className="px-3 py-1 bg-red-500/20 text-red-400 text-[10px] font-bold rounded-full">HEATMAP ON</span>
                                <span className="px-3 py-1 bg-white/5 text-text-dim text-[10px] font-bold rounded-full">UNITS: 12 ACTIVE</span>
                            </div>
                        </div>
                        <Map />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { label: "Active SOS", val: "02", color: "text-red-500" },
                            { label: "Pending Calls", val: "14", color: "text-orange-400" },
                            { label: "Patrol Units", val: "28", color: "text-indigo-400" },
                            { label: "Response Time", val: "4.2m", color: "text-green-400" }
                        ].map((stat, i) => (
                            <div key={i} className="glass-card p-4">
                                <p className="text-xs text-text-dim uppercase font-semibold mb-1">{stat.label}</p>
                                <p className={`text-2xl font-bold ${stat.color}`}>{stat.val}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Dispatch & Incidents */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="glass-card p-6 h-full flex flex-col">
                        <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                            <Bell size={20} className="text-red-400" />
                            Live Incident Log
                        </h3>
                        <div className="space-y-4 flex-1 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
                            {[
                                { type: "SOS", loc: "Adayar", time: "2m ago", status: "Critical" },
                                { type: "Suspicious", loc: "T. Nagar", time: "8m ago", status: "Investigating" },
                                { type: "Patrol Check", loc: "Guindy", time: "15m ago", status: "Normal" },
                                { type: "SOS", loc: "Velachery", time: "22m ago", status: "Resolved" },
                            ].map((inc, i) => (
                                <div key={i} className="p-4 rounded-lg bg-white/5 border border-white/5 hover:border-red-500/30 transition-all cursor-pointer">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${inc.type === 'SOS' ? 'bg-red-500 text-white' : 'bg-indigo-500/20 text-indigo-400'}`}>
                                            {inc.type}
                                        </span>
                                        <span className="text-[10px] text-text-dim">{inc.time}</span>
                                    </div>
                                    <p className="font-medium text-sm">{inc.loc}</p>
                                    <p className="text-xs text-text-dim mt-1">Status: {inc.status}</p>
                                </div>
                            ))}
                        </div>
                        <button className="btn btn-primary w-full mt-6 bg-red-600 hover:bg-red-700 shadow-red-600/20">
                            <Send size={18} />
                            Dispatch Unit
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PoliceDashboard;
