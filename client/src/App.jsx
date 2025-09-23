import MultiSensorChart from './components/MultiSensorChart';
import './App.css';
import IMUSliders from './components/IMUSliders';
import IMUThreeScene from './components/IMUThreeScene';

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-8">
      <div className="bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 shadow-2xl p-6 md:p-8 max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-r from-cyan-400 to-purple-500 rounded-xl shadow-lg mb-3">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent mb-2">
            Multi-Sensor Dashboard
          </h1>
          <p className="text-gray-300 text-sm">Real-time temperature & humidity monitoring</p>
        </div>

        {/* Main Chart Container */}
        <div className="bg-black/30 rounded-2xl p-4 border border-white/10 shadow-xl">
          <MultiSensorChart />
        </div>

        {/* IMU Controls */}
        <div className="mt-6">
          <div className="bg-black/30 rounded-2xl p-4 border border-white/10 shadow-xl max-w-md ml-auto">
            <IMUSliders />
          </div>
        </div>

        {/* IMU Visualizer */}
        <div className="mt-6">
          <div className="bg-black/30 rounded-2xl p-4 border border-white/10 shadow-xl">
            <IMUThreeScene />
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-gray-400 text-xs">
          <p>Live data streaming from multiple sensors • Updated in real-time</p>
        </div>
      </div>
    </div>
  );
}

export default App;