import asyncio
import websockets
import json
import random
import time

async def send_data():
    uri = "ws://localhost:8000/ws/sensor/humidity"
    async with websockets.connect(uri) as websocket:
        while True:
            # Simulate humidity reading (30% to 80%)
            simulated_humidity = round(random.uniform(30.0, 80.0), 2)
            timestamp = int(time.time() * 1000)

            data_packet = {
                "timestamp": timestamp,
                "value": simulated_humidity,
                "unit": "%"
            }
            
            await websocket.send(json.dumps(data_packet))
            print(f"Humidity Sent: {data_packet}")
            await asyncio.sleep(0.1)  # Send every second

asyncio.get_event_loop().run_until_complete(send_data())