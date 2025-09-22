import asyncio
import websockets
import json
import random
import time

async def send_data():
    uri = "ws://localhost:8000/ws/sensor/temperature"
    async with websockets.connect(uri) as websocket:
        while True:
            # Simulate temperature reading (20°C to 30°C)
            simulated_temperature = round(random.uniform(20.0, 30.0), 2)
            timestamp = int(time.time() * 1000)

            data_packet = {
                "timestamp": timestamp,
                "value": simulated_temperature,
                "unit": "°C"
            }
            
            await websocket.send(json.dumps(data_packet))
            print(f"Temperature Sent: {data_packet}")
            await asyncio.sleep(0.1)  # Send every second

asyncio.get_event_loop().run_until_complete(send_data())