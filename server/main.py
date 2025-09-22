from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI()

# Add CORS middleware to allow requests from your Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173/api"],  # Vite's default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Manager class to handle connected frontend clients
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self.sensor_data={
            "temperature":[],
            "humidity":[]
        }

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str, sensor_type: str):
        data_dict = json.loads(message)
        
        # Store data by sensor type
        self.sensor_data[sensor_type].append(data_dict)
        # Keep only recent data (last 100 points)
        self.sensor_data[sensor_type] = self.sensor_data[sensor_type][-100:]
        
        # Add sensor type to the data
        data_dict["sensor_type"] = sensor_type
        
        # Broadcast to all connected dashboards
        for connection in self.active_connections:
            await connection.send_text(json.dumps(data_dict))

manager = ConnectionManager()

# WebSocket endpoint for the React frontend to connect to
@app.websocket("/ws/dashboard")
async def websocket_dashboard_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # Keep the connection open
        while True:
            # We don't expect to receive messages from the dashboard, but we need to keep the connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        print("Dashboard client disconnected")

# WebSocket endpoint for the ESP32 simulator to connect to
@app.websocket("/ws/sensor/temperature")
async def temperature_sensor_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            await manager.broadcast(data, "temperature")
    except WebSocketDisconnect:
        print("Temperature sensor disconnected")

@app.websocket("/ws/sensor/humidity")
async def humidity_sensor_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            await manager.broadcast(data, "humidity")
    except WebSocketDisconnect:
        print("Humidity sensor disconnected")

# Optional: Root endpoint to test if server is running
@app.get("/")
def read_root():
    return {"Hello": "World"}

# To run: uvicorn main:app --reload --host 0.0.0.0 --port 8000