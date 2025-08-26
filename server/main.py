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

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        # Send data to ALL connected frontend clients
        for connection in self.active_connections:
            await connection.send_text(message)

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
@app.websocket("/ws/sensor")
async def websocket_sensor_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            # Wait for a message from the sensor
            data = await websocket.receive_text()
            # The sensor sends its data. Immediately broadcast it to all dashboards.
            await manager.broadcast(data)
    except WebSocketDisconnect:
        print("Sensor simulator disconnected")

# Optional: Root endpoint to test if server is running
@app.get("/")
def read_root():
    return {"Hello": "World"}

# To run: uvicorn main:app --reload --host 0.0.0.0 --port 8000