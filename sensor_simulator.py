import asyncio
import websockets
import json
import time
import math
import random

async def send_data():
    uri = "ws://localhost:8000/ws/sensor"

    t = 0  # time counter
    step = 0.1  # how fast the "noise" changes

    async with websockets.connect(uri) as websocket:
        while True:
            # Base smooth signal using sine wave
            smooth_val = math.sin(t)

            # Add small jitter for realism
            jitter = random.uniform(-0.1, 0.1)

            # Scale to temperature range (20–30°C)
            simulated_temperature = round(25 + (smooth_val + jitter) * 5, 2)

            timestamp = int(time.time() * 1000)

            data_packet = {
                "timestamp": timestamp,
                "temperature": simulated_temperature
            }

            await websocket.send(json.dumps(data_packet))
            print(f"Sent: {data_packet}")

            # Advance time
            t += step

            await asyncio.sleep(0.1)

# Run the simulator
asyncio.get_event_loop().run_until_complete(send_data())
