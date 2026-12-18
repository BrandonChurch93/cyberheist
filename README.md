# CYBER HEIST 2089 🎮

A rhythm-based lane runner where players dodge obstacles synchronized to EDM music while racing through cyberpunk environments.

![CYBER HEIST 2089](public/assets/social-share.png)

## 🚀 Live Demo

Play now: [https://cyber-heist-2089.vercel.app/](https://cyber-heist-2089.vercel.app/)

## 🎯 About

CYBER HEIST 2089 is a high-octane rhythm game that combines:

- **Music-synchronized gameplay** - Obstacles spawn to the beat
- **Lane-based mechanics** - 5 lanes with elevated premium zones
- **Resource management** - Balance health, brake overheat, and lane timers
- **Neo-cyberpunk aesthetic** - Clean, geometric visuals with neon accents
- **4 unique levels** - Each with distinct themes and escalating difficulty

## 🎮 Controls

### Desktop

- **A/D** or **Arrow Keys** - Switch lanes
- **W** or **Space** - Jump (double tap for double jump)
- **S** or **Shift** - Brake (slows time, watch overheat!)

### Mobile

- **Swipe Left/Right** - Switch lanes
- **Tap** - Jump (double tap for double jump)
- **Hold** - Brake

## 🛠 Tech Stack

- **Three.js** - 3D graphics and rendering
- **Tone.js** - Music playback and beat synchronization
- **Howler.js** - Sound effects
- **GSAP** - Smooth animations
- **Firebase** - Leaderboard backend
- **Vite** - Build tooling

## 🚦 Development

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/BrandonChurch93/cyberheist.git
cd cyberheist

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Project Structure

```
cyber-heist-2089/
├── public/          # Static assets
├── src/
│   ├── config/      # Game configuration
│   ├── core/        # Core game systems
│   ├── entities/    # Game objects
│   ├── levels/      # Level definitions
│   ├── managers/    # Game managers
│   ├── systems/     # Technical systems
│   ├── ui/          # UI components
│   └── utils/       # Utility functions
├── styles/          # CSS styles
└── data/           # Game data (beatmaps, patterns)
```

## 🎨 Design Philosophy

- **Geometric Abstraction** - All visuals use mathematical shapes
- **Performance First** - 60 FPS on all target devices
- **Music-Driven** - Every gameplay element syncs to the beat
- **Accessible Challenge** - Easy to learn, difficult to master

## 📊 Performance Targets

- Load Time: < 3 seconds on 50Mbps
- Frame Rate: 60 FPS minimum
- Memory Usage: < 400MB desktop, < 200MB mobile
- Input Latency: < 16ms

## 🏆 Features

- 4 unique cyberpunk environments
- Dynamic difficulty progression
- Online leaderboard system
- Mobile-optimized controls
- Customizable quality settings
- Beat-synchronized visual effects

## 👨‍💻 Developer

Created by Brandon Church

- Portfolio: [www.brandonchurchportfolio.com](https://www.brandonchurchportfolio.com)
- GitHub: [@BrandonChurch93](https://github.com/BrandonChurch93)

## 📄 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- Music from Pixabay
- Three.js community for excellent documentation
- Beta testers for valuable feedback

---

_CYBER HEIST 2089 - Escape the System. Ride the Beat._
