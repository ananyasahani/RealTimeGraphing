from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json

app = FastAPI()

# Add CORS middleware to allow requests from your Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
    ],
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
            "humidity":[],
            "imu":[],
        }
        # Store the most recent IMU quaternion for HTTP GET consumers
        self.latest_imu_quaternion: dict | None = None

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
        if sensor_type == "imu":
            # Persist last IMU quaternion payload for HTTP GET
            self.latest_imu_quaternion = data_dict
        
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

# IMU WebSocket endpoint: accepts quaternion payloads and broadcasts to dashboards
@app.websocket("/ws/sensor/imu")
async def imu_sensor_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            # Expected payload example: {"w": 1, "x": 0, "y": 0, "z": 0}
            await manager.broadcast(data, "imu")
    except WebSocketDisconnect:
        print("IMU sensor disconnected")


# HTTP API for IMU: allows slider-driven clients to set/get quaternion
class Quaternion(BaseModel):
    w: float
    x: float
    y: float
    z: float


@app.get("/api/imu")
def get_imu_quaternion():
    # Return the most recent quaternion, or identity if none yet
    if manager.latest_imu_quaternion is not None:
        # Only return quaternion without transport metadata
        data = manager.latest_imu_quaternion
        return {
            "w": data.get("w", 1.0),
            "x": data.get("x", 0.0),
            "y": data.get("y", 0.0),
            "z": data.get("z", 0.0),
        }
    return {"w": 1.0, "x": 0.0, "y": 0.0, "z": 0.0}


@app.post("/api/imu")
async def set_imu_quaternion(q: Quaternion):
    # Save and broadcast as if it came from the IMU WebSocket
    payload = {"w": q.w, "x": q.x, "y": q.y, "z": q.z}
    manager.latest_imu_quaternion = payload
    await manager.broadcast(json.dumps(payload), "imu")
    return {"status": "ok"}

# Optional: Root endpoint to test if server is running
@app.get("/")
def read_root():
    return {"Hello": "World"}

# To run: uvicorn main:app --reload --host 0.0.0.0 --port 8000