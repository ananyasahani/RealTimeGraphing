import LiveTemperatureChart from './components/LiveTemperatureChart';
import './App.css'

function App() {
  return (
    <div className="App">
      <h1>ESP32 Live Temperature Monitor</h1>
      <LiveTemperatureChart />
    </div>
  );
}

export default App;