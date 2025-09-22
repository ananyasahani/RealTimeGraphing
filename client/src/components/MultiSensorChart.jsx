import React, { useState, useEffect, useRef } from 'react';
import Plot from 'react-plotly.js';

const MultiSensorChart = () => {
  const [sensorData, setSensorData] = useState({
    temperature: { values: [], timestamps: [], current: 0 },
    humidity: { values: [], timestamps: [], current: 0 }
  });

  const [connectionStatus, setConnectionStatus] = useState('Disconnected');
  const socketRef = useRef(null);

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
          const data = JSON.parse(event.data);
          console.log('Received:', data);

          setSensorData((prev) => {
            const newData = { ...prev };

            if (data.sensor_type === 'temperature') {
              newData.temperature = {
                values: [...prev.temperature.values, data.value].slice(-100),
                timestamps: [...prev.temperature.timestamps, new Date(data.timestamp)].slice(-100),
                current: data.value
              };
            } else if (data.sensor_type === 'humidity') {
              newData.humidity = {
                values: [...prev.humidity.values, data.value].slice(-100),
                timestamps: [...prev.humidity.timestamps, new Date(data.timestamp)].slice(-100),
                current: data.value
              };
            }

            return newData;
          });
        } catch (error) {
          console.error('Error parsing message:', error);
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

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, []);

  // Plotly data
  const plotData = [
    {
      x: sensorData.temperature.timestamps,
      y: sensorData.temperature.values,
      type: 'scattergl',
      mode: 'lines',
      name: 'Temperature',
      line: { color: '#ff7f0e', width: 2, shape: 'spline'},
      marker: { size: 4 },
      hovertemplate: 'Time: %{x}<br>Temp: %{y:.2f}°C<extra></extra>',
      yaxis: 'y'
    },
    {
      x: sensorData.humidity.timestamps,
      y: sensorData.humidity.values,
      type: 'scattergl',
      mode: 'lines',
      name: 'Humidity',
      line: { color: '#1f77b4', width: 2, shape: 'spline' },
      marker: { size: 4 },
      hovertemplate: 'Time: %{x}<br>Humidity: %{y:.2f}%<extra></extra>',
      yaxis: 'y2'
    }
  ];

  const layout = {
    title: {
      text: '🌡️ Temperature & 💧 Humidity (Real-Time)',
      font: { size: 22, family: 'Arial, sans-serif' },
      x: 0.5,
      xanchor: 'center'
    },
    plot_bgcolor: '#f9fafb',
    paper_bgcolor: '#f9fafb',
    xaxis: {
      title: 'Time',
      type: 'date',
      gridcolor: 'rgba(0,0,0,0.1)',
      tickformat: '%H:%M:%S'
    },
    yaxis: {
      title: 'Temperature (°C)',
      gridcolor: 'rgba(0,0,0,0.1)',
      titlefont: { color: '#ff7f0e' },
      tickfont: { color: '#ff7f0e' }
    },
    yaxis2: {
      title: 'Humidity (%)',
      gridcolor: 'rgba(0,0,0,0.1)',
      titlefont: { color: '#1f77b4' },
      tickfont: { color: '#1f77b4' },
      overlaying: 'y',
      side: 'right'
    },
    margin: { t: 60, b: 50, l: 60, r: 60 },
    legend: { x: 0.5, y: 1.15, orientation: 'h', xanchor: 'center' },
    transition: { duration: 300, easing: 'cubic-in-out' }
  };

  return (
    <div className="relative">
      {/* Connection status */}
      <div className="absolute top-4 left-4 z-10">
        <div className="bg-gray-800 text-white px-3 py-1 rounded-lg text-xs shadow-md">
          Status: {connectionStatus}
        </div>
      </div>

      {/* Current values */}
      <div className="absolute top-4 right-4 z-10 flex gap-4">
        <div className="bg-orange-500 text-white px-3 py-2 rounded-lg shadow-md">
          <div className="text-xs">Temperature</div>
          <div className="font-bold text-lg">{sensorData.temperature.current.toFixed(1)}°C</div>
        </div>
        <div className="bg-blue-500 text-white px-3 py-2 rounded-lg shadow-md">
          <div className="text-xs">Humidity</div>
          <div className="font-bold text-lg">{sensorData.humidity.current.toFixed(1)}%</div>
        </div>
      </div>

      {/* Chart */}
      <Plot
        data={plotData}
        layout={layout}
        config={{
          responsive: true,
          displayModeBar: false,
          displaylogo: false
        }}
        style={{ width: '100%', height: '500px' }}
      />
    </div>
  );
};

export default MultiSensorChart;
