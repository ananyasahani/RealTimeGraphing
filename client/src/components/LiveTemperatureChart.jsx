import React, { useState, useEffect, useRef } from 'react';
import Plot from 'react-plotly.js';

const LiveTemperatureChart = () => {
  const [data, setData] = useState({ timestamps: [], temperatures: [] });
  const [currentTemp, setCurrentTemp] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState('Disconnected');
  const socketRef = useRef(null);
  const bufferRef = useRef([]);

  useEffect(() => {
    console.log('Connecting to WebSocket...');
    setConnectionStatus('Connecting...');
    
    try {
      socketRef.current = new WebSocket('ws://localhost:8000/ws/dashboard');

      socketRef.current.onopen = () => {
        console.log('WebSocket connection established');
        setConnectionStatus('Connected');
      };

      socketRef.current.onmessage = (event) => {
        try {
          const newDataPoint = JSON.parse(event.data);
          console.log('Received data:', newDataPoint);

          // Push into buffer
          bufferRef.current.push({
            t: new Date(newDataPoint.timestamp),
            v: newDataPoint.temperature
          });

          setCurrentTemp(newDataPoint.temperature);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      socketRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('Connection Error');
      };

      socketRef.current.onclose = () => {
        console.log('WebSocket connection closed');
        setConnectionStatus('Disconnected');
      };

    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      setConnectionStatus('Failed to connect');
    }

    // Flush buffer periodically
    const interval = setInterval(() => {
      if (bufferRef.current.length > 0) {
        const batch = [...bufferRef.current];
        bufferRef.current = [];
        
        setData(currentData => {
          const updatedTimestamps = [...currentData.timestamps, ...batch.map(p => p.t)].slice(-100);
          const updatedTemperatures = [...currentData.temperatures, ...batch.map(p => p.v)].slice(-100);
          
          console.log('Updating chart with', batch.length, 'new points. Total points:', updatedTimestamps.length);
          
          return { 
            timestamps: updatedTimestamps, 
            temperatures: updatedTemperatures 
          };
        });
      }
    }, 100);

    return () => {
      clearInterval(interval);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  // Debug: Log when component re-renders
  useEffect(() => {
    console.log('Chart re-rendered with', data.timestamps.length, 'data points');
  }, [data]);

  return (
    <div className="relative">
      {/* Connection status and debug info */}
      <div className="absolute top-4 left-4 z-10">
        <div className="bg-gray-800 text-white px-3 py-1 rounded-lg text-xs">
          Status: {connectionStatus} | Points: {data.timestamps.length}
        </div>
      </div>

      {/* Live temperature badge */}
      <div className="absolute top-4 right-4 z-10">
        <div className="bg-gradient-to-r from-cyan-500 to-purple-500 text-white px-4 py-2 rounded-full shadow-lg">
          <span className="text-sm font-medium">NOW: </span>
          <span className="font-bold text-xl">{currentTemp.toFixed(1)}°C</span>
        </div>
      </div>

      {/* Fallback if no data */}
      {data.timestamps.length === 0 ? (
        <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
          <div className="text-gray-500 text-center">
            <div className="text-lg font-semibold">Waiting for data...</div>
            <div className="text-sm">Status: {connectionStatus}</div>
            <div className="text-xs mt-2">Check browser console for connection details</div>
          </div>
        </div>
      ) : (
        <Plot
          data={[{
            x: data.timestamps,
            y: data.temperatures,
            type: 'scatter',
            mode: 'lines',
            line: { color: '#22d3ee', width: 3, shape: 'spline' },
            fill: 'tozeroy',
            fillcolor: 'rgba(34, 211, 238, 0.1)',
          }]}
          layout={{
            plot_bgcolor: 'rgba(0,0,0,0)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            font: { color: '#333', family: 'Arial' },
            title: { text: 'LIVE TEMPERATURE TREND', font: { size: 18 }, x: 0.05 },
            xaxis: { 
              title: { text: 'Time', font: { size: 12 } },
              type: 'date',
              gridcolor: 'rgba(0,0,0,0.1)' 
            },
            yaxis: { 
              title: { text: 'Temperature (°C)', font: { size: 12 } }, 
              gridcolor: 'rgba(0,0,0,0.1)' 
            },
            margin: { t: 50, b: 50, l: 60, r: 30 },
            hovermode: 'x unified',
            showlegend: false
          }}
          config={{ 
            responsive: true, 
            displayModeBar: true,
            displaylogo: false
          }}
          style={{ width: '100%', height: '450px' }}
        />
      )}
    </div>
  );
};

export default LiveTemperatureChart;