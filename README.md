# 3D Racing Challenge

A 3D racing game prototype built with **Three.js** and **Cannon.js**, featuring realistic physics simulation and interactive car controls.

## Features

- Complete 3D environment with camera, lighting, and track
- Realistic physics simulation with gravity and collisions
- Interactive car controls with keyboard (WASD or Arrow keys)
- Lap counting system (complete 3 laps to finish)
- Real-time HUD showing speed, lap count, and timer
- Dynamic camera that follows the car

## Getting Started

1. Open `index.html` in a modern web browser
2. Or run a local server:
   ```bash
   npm install
   npm run dev
   ```

## How to Play

- Press **SPACE** to start
- **W/↑** - Accelerate | **S/↓** - Brake/Reverse
- **A/←** - Turn Left | **D/→** - Turn Right
- Complete 3 laps to finish

## Project Structure

```
Challange3D_1/
├── index.html          # Main HTML file with import map
├── package.json        # Project dependencies
├── README.md          # This file
└── src/
    ├── main.js        # Main game logic and Three.js/Cannon.js code
    └── styles.css     # Styling for UI elements
```

## Technologies Used

- **Three.js** (v0.164) - 3D graphics rendering
- **Cannon.js** (v0.20.0) - Physics simulation engine
- **ES6 Modules** - Modern JavaScript module system

