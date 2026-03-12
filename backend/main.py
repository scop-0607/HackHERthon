import uvicorn
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
import socketio
import os
from typing import List, Dict
from pydantic import BaseModel
from dotenv import load_dotenv

# Load models and logic (to be implemented)
from services.danger_index import calculate_danger_index

load_dotenv()

app = FastAPI(title="SHEild AI API")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Socket.io Setup
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
socket_app = socketio.ASGIApp(sio, app)

class CrimeCounts(BaseModel):
    crimes: Dict[str, int]

class District(BaseModel):
    name: str
    crimes: Dict[str, int]

# Dummy data for initial demonstration
districts_data = [
    { 
        "name": "Chennai", 
        "crimes": { "Rape": 800, "Murder": 200, "Kidnapping & Abduction": 500, "Assault / Molestation": 2000, "Sexual Harassment (Public)": 1000 }
    },
    { 
        "name": "Coimbatore", 
        "crimes": { "Rape": 150, "Murder": 40, "Kidnapping & Abduction": 100, "Assault / Molestation": 400, "Sexual Harassment (Public)": 200 }
    },
    { 
        "name": "Ariyalur", 
        "crimes": { "Rape": 10, "Murder": 5, "Kidnapping & Abduction": 10, "Assault / Molestation": 50, "Sexual Harassment (Public)": 20 }
    }
]

@app.get("/api/danger-index")
async def get_danger_index():
    results = calculate_danger_index(districts_data)
    return results

# Socket.io events
@sio.event
async def connect(sid, environ):
    print(f"User connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"User disconnected: {sid}")

@sio.on("share-location")
async def handle_share_location(sid, data):
    # Broadcast location to all other connected clients
    await sio.emit("location-update", data, skip_sid=sid)
    print(f"Location update from {data.get('userId')}: {data.get('lat')}, {data.get('lng')}")

if __name__ == "__main__":
    uvicorn.run(socket_app, host="0.0.0.0", port=5000)
