import React, { useEffect, useRef, useState } from "react";
import Plot from "react-plotly.js";

const LiveTemperatureChart = () => {
  // State only for Plotly props (updated ~10fps)
  const [plotData, setPlotData] = useState([
    {
      x: [],          // ms timestamps or Date objects
      y: [],          // temperatures (optionally smoothed)
      type: "scattergl",
      mode: "lines",
      line: { width: 2 },
      // If you really want rounded lines (visual), you can add: line: { shape: "spline" }
    },
  ]);

  const [layout, setLayout] = useState({
    title: "Live Temperature Data from ESP32",
    xaxis: { title: "Time", type: "date" }, // crucial: date axis -> ms precision
    yaxis: { title: "Temperature (°C)" },
    margin: { t: 30, b: 30, l: 50, r: 10 },
    uirevision: "lock", // keeps zoom/pan when data updates
  });

  // Buffers & refs that do NOT trigger React renders each message
  const wsRef = useRef(null);
  const bufferRef = useRef([]);       // incoming raw points [{t, v}]
  const xRef = useRef([]);            // full x series (ms)
  const yRef = useRef([]);            // full y series (smoothed)
  const lastEMARef = useRef(null);    // EMA state
  const maxPoints = 1000;             // keep last N
  const emaAlpha = 0.25;              // smoothing strength (0..1), lower = smoother

  useEffect(() => {
    // 1) Connect WebSocket
    wsRef.current = new WebSocket("ws://localhost:8000/ws/dashboard");

    wsRef.current.onmessage = (event) => {
      const dp = JSON.parse(event.data);
      // Use raw timestamp with ms resolution
      const t = dp.timestamp;      // number of ms since epoch
      const v = dp.temperature;    // raw temp
      bufferRef.current.push({ t, v });
    };

    wsRef.current.onclose = () => {
      console.log("Dashboard WS closed");
    };

    // 2) Start a render loop (10 fps) to batch updates
    const interval = setInterval(() => {
      if (bufferRef.current.length === 0) return;

      // Drain the buffer
      const batch = bufferRef.current.splice(0, bufferRef.current.length);

      // Append, smooth with EMA, and enforce maxPoints
      for (const { t, v } of batch) {
        // EMA smoothing
        let smoothed = v;
        if (lastEMARef.current == null) {
          lastEMARef.current = v;
        } else {
          smoothed =
            emaAlpha * v + (1 - emaAlpha) * lastEMARef.current;
          lastEMARef.current = smoothed;
        }

        xRef.current.push(t);
        yRef.current.push(Number(smoothed.toFixed(2)));

        if (xRef.current.length > maxPoints) xRef.current.shift();
        if (yRef.current.length > maxPoints) yRef.current.shift();
      }

      // Update React state once per tick
      setPlotData((prev) => [
        {
          ...prev[0],
          x: [...xRef.current], // copy arrays for React change detection
          y: [...yRef.current],
        },
      ]);
    }, 100); // ~10FPS

    return () => {
      clearInterval(interval);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  return (
    <div>
      <Plot
        data={plotData}
        layout={layout}
        style={{ width: "100%", height: "400px" }}
        config={{ responsive: true }}
        useResizeHandler
      />
    </div>
  );
};

export default LiveTemperatureChart;
