# 🌍 Environmental Impact Simulator

A comprehensive interactive simulation tool for tracking maritime vessels and aircraft while analyzing their environmental impact through gamified scenarios.

## Features

### 🎮 Interactive Simulation Dashboard
- **Real-time vessel and aircraft tracking** on an interactive map
- **Route simulation** from India to USA (East/West Coast) and China to Europe
- **Time manipulation** (1x, 3x, 5x, 10x, 20x speed) to fast-forward simulations
- **Live statistics** tracking cost, emissions, time, and progress

### 🗺️ Map Features
- Interactive Leaflet.js map with OpenStreetMap tiles
- Visual route paths with waypoints
- Animated vehicle markers (🚢 ships, ✈️ aircraft)
- Click-to-add events directly on the map
- Event markers showing disruption locations

### ⚠️ Event System
Add realistic maritime/aviation disruptions during simulation:
- 🌪 **Storm** - Severe weather causing delays and increased fuel consumption
- ⚙ **Mechanical Fault** - Engine problems requiring repairs
- ⏰ **Port Delay** - Waiting due to congestion
- ☠ **Piracy Threat** - Route deviation to avoid danger zones
- 💧 **Fuel Leak** - Environmental hazard requiring immediate attention
- ✏ **Custom Events** - Create your own scenarios with customizable parameters

### 📊 Real-Time Statistics
Track multiple metrics simultaneously:

#### Cost Analysis
- Base operational costs
- Delay-related costs
- Event-induced expenses
- Total journey cost

#### CO₂ Emissions
- Base emissions calculation
- Excess emissions from events
- Fuel efficiency percentage
- Multiple fuel type support (HFO, Diesel, LNG, Biofuel)

#### Time Tracking
- Elapsed simulation time
- Estimated time of arrival (ETA)
- Total delay hours
- Progress percentage

### 📈 Data Visualization
- **Emissions Chart**: Line graph showing cumulative CO₂ emissions over time
- **Cost Chart**: Bar chart breaking down cost components
- Real-time chart updates during simulation

### 🛰 Live Data Feed
Three tabs with refreshable data:
- **Vessels**: Maritime traffic information (MMSI, speed, course, destination)
- **Aircraft**: Air traffic data (callsign, altitude, speed, route)
- **Weather**: Maritime weather conditions with alert levels

*Note: Live data uses simulated examples. In production, integrate with:*
- VesselFinder API or MarineTraffic for ship tracking
- OpenSky Network for aircraft data
- OpenWeatherMap for weather information

## Technical Stack

- **HTML5** - Semantic structure
- **CSS3** - Modern styling with gradients, animations, responsive design
- **JavaScript (ES6+)** - Application logic
- **Leaflet.js** - Interactive mapping
- **Chart.js** - Data visualization
- **OpenStreetMap** - Map tiles

## File Structure

```
/workspace
├── index.html      # Main HTML structure
├── styles.css      # Complete styling
├── app.js          # Application logic
└── README.md       # This documentation
```

## How to Use

1. **Open the application**: Open `index.html` in a modern web browser
2. **Configure simulation**:
   - Select vehicle type (Ship or Airplane)
   - Choose a route (India→USA, China→Europe, or Custom)
   - Set cargo weight
   - Select fuel type
3. **Start simulation**: Click "▶ Start Simulation"
4. **Add events**: Click event buttons or click on the map path
5. **Adjust speed**: Use time speed buttons (1x-20x) to accelerate simulation
6. **Monitor statistics**: Watch real-time updates on costs and emissions
7. **Analyze results**: Review charts and final statistics

## Simulation Calculations

### Emissions Formula
```
Base Emissions = Distance × Cargo Weight × Emission Factor
Excess Emissions = Base Emissions × (Event Penalty % / 100)
Total Emissions = Base + Excess
```

### Cost Formula
```
Base Cost = Time (hours) × Daily Rate / 24
Delay Cost = Delay Hours × Daily Rate / 24
Event Cost = Σ(Event Delays × Daily Rate × Multiplier)
Total Cost = Base + Delay + Event Costs
```

### Emission Factors (kg CO₂ per ton-km)
- Heavy Fuel Oil (HFO): 0.015
- Marine Diesel: 0.012
- LNG: 0.010
- Biofuel Blend: 0.005

### Daily Operating Costs
- Cargo Ship: $25,000/day
- Airplane: $150,000/day

## Event Impacts

| Event | Delay (hrs) | Cost Multiplier | Emission Increase |
|-------|-------------|-----------------|-------------------|
| Storm | 24 | 1.5x | +50% |
| Mechanical Fault | 48 | 2.0x | +30% |
| Port Delay | 36 | 1.3x | +10% |
| Piracy Threat | 12 | 3.0x | +40% |
| Fuel Leak | 18 | 4.0x | +100% |

## Responsive Design

The application is fully responsive and works on:
- Desktop (1920×1080 and above)
- Laptop (1366×768)
- Tablet (768×1024)
- Mobile (375×667 and above)

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Future Enhancements

Potential improvements for production use:
1. **Real API Integration**: Connect to actual AIS/ADS-B feeds
2. **User Accounts**: Save simulation scenarios
3. **Export Reports**: PDF/CSV export of results
4. **Multi-vehicle**: Track multiple vessels simultaneously
5. **Advanced Weather**: Real-time weather routing
6. **Port Database**: Detailed port information and fees
7. **Carbon Credits**: Calculate offset requirements
8. **Historical Data**: Compare with past voyages

## Educational Value

This simulator helps users understand:
- Environmental impact of global shipping
- Cost implications of maritime disruptions
- Trade-offs between speed, cost, and emissions
- Importance of efficient route planning
- Effect of fuel choices on carbon footprint

## License

This project is created for educational and demonstration purposes.

## Credits

- Map data: © OpenStreetMap contributors
- Icons: Emoji and custom CSS icons
- Libraries: Leaflet.js, Chart.js

---

**Enjoy exploring the environmental impact of global transportation!** 🌱⚓✈️