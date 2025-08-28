import React from 'react';
import { Activity, Database, Wifi } from 'lucide-react';

const StatsCards = ({ currentTemp, dataPoints, status }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div className="bg-gradient-to-br from-cyan-500/20 to-cyan-600/20 rounded-2xl p-5 border border-cyan-400/30">
        <div className="flex items-center mb-3">
          <Activity className="w-5 h-5 text-cyan-400 mr-2" />
          <div className="text-cyan-300 text-sm font-medium">CURRENT TEMP</div>
        </div>
        <div className="text-3xl font-bold text-white">{currentTemp}°C</div>
        <div className="text-cyan-200 text-sm">±0.2°C</div>
      </div>
      
      <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-2xl p-5 border border-purple-400/30">
        <div className="flex items-center mb-3">
          <Database className="w-5 h-5 text-purple-400 mr-2" />
          <div className="text-purple-300 text-sm font-medium">DATA POINTS</div>
        </div>
        <div className="text-3xl font-bold text-white">{dataPoints}</div>
        <div className="text-purple-200 text-sm">Last hour</div>
      </div>
      
      <div className="bg-gradient-to-br from-green-500/20 to-green-600/20 rounded-2xl p-5 border border-green-400/30">
        <div className="flex items-center mb-3">
          <Wifi className="w-5 h-5 text-green-400 mr-2" />
          <div className="text-green-300 text-sm font-medium">STATUS</div>
        </div>
        <div className="text-3xl font-bold text-white">{status}</div>
        <div className="text-green-200 text-sm">Connected</div>
      </div>
    </div>
  );
};

export default StatsCards;