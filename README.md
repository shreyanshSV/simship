# 🌍 Environmental Impact Simulator

An interactive web-based simulation tool for tracking environmental impact and costs of maritime and air transport. This mini-game style dashboard lets you simulate voyages, add disruptive events, and see real-time effects on emissions, costs, and delivery times.

## 🚀 Features

### Core Functionality
- **Interactive Map**: Real-time visualization of ship/airplane movement from origin to destination
- **Multiple Routes**: 
  - India → USA (East Coast)
  - India → USA (West Coast)
  - China → Europe
  - UAE → Brazil
- **Transport Modes**: Switch between cargo ships and airplanes
- **Fuel Types**: Choose from HFO, Diesel, LNG, or Biofuel with different emission factors

### Simulation Controls
- **Time Manipulation**: Speed up simulation with 1x, 3x, 5x, 10x, or 20x speed
- **Pause/Resume**: Control the simulation flow
- **Reset**: Start over anytime

### Event System
Add disruptive events during the voyage:
- 🌪️ **Storm** - Reduces speed, adds delay and emissions
- 🔧 **Mechanical Fault** - Major delays and repair costs
- ⏰ **Port Delay** - Waiting time at ports
- ☠️ **Piracy Threat** - Security risks and route changes
- 🛢️ **Fuel Leak** - Environmental disaster with high emissions
- 🚦 **Traffic Congestion** - Port congestion delays
- 📝 **Custom Events** - Create your own scenarios!

### Interactive Map Features
- Click anywhere on the route path to trigger random events
- Visual effects show event locations
- Real-time vehicle position tracking
- Progress bar showing journey completion

### Real-time Statistics
- 💰 **Total Cost** - Accumulated shipping costs
- 🏭 **CO₂ Emissions** - Total carbon footprint
- ⏱️ **Elapsed Time** - Journey duration
- 🎯 **ETA** - Estimated time of arrival
- ⚡ **Efficiency** - Operational efficiency percentage
- 🌊 **Current Speed** - Real-time speed in knots

### Live Data Feed
- 🚢 **Vessel Tracking** - Real ship data with locations and emissions
- ✈️ **Aircraft Data** - Flight information and environmental impact
- 🌤️ **Weather Conditions** - Maritime weather alerts affecting routes

### Visual Analytics
- Dynamic line charts for emissions tracking
- Cost progression graphs
- Color-coded event logs
- Animated progress indicators

## 🛠️ Installation & Usage

### Option 1: Direct Browser (Easiest)
1. Clone or download this repository
2. Open `index.html` directly in any modern web browser
3. No installation required!

### Option 2: Local Server (Recommended)

#### Using Python
```bash
cd /workspace
python -m http.server 8000
```
Then open: `http://localhost:8000`

#### Using Node.js
```bash
npm install -g http-server
cd /workspace
http-server
```
Then open the displayed URL

#### Using PHP
```bash
cd /workspace
php -S localhost:8000
```
Then open: `http://localhost:8000`

## 🎮 How to Play

1. **Setup**: Select transport mode, route, and fuel type
2. **Start**: Click "Start Simulation" button
3. **Monitor**: Watch the vehicle move on the map in real-time
4. **Interact**: 
   - Click event buttons to add disruptions
   - Click on the blue path line to trigger random events
   - Create custom events with specific parameters
5. **Control Time**: Use speed slider or preset buttons (1x-20x) to fast-forward
6. **Analyze**: Check statistics and charts for environmental and financial impact
7. **Complete**: Wait for the journey to finish and review total impact

## 📊 Technical Details

### Technologies Used
- **HTML5** - Structure and semantics
- **CSS3** - Modern styling with gradients and animations
- **JavaScript (ES6+)** - Application logic
- **Leaflet.js** - Interactive mapping
- **Chart.js** - Data visualization
- **OpenStreetMap** - Map tiles

### File Structure
```
/workspace
├── index.html      # Main HTML structure
├── styles.css      # All styling
├── app.js          # Application logic
└── README.md       # This file
```

### Key Algorithms
- **Great Circle Path Calculation**: Interpolates points along the route
- **Emission Calculation**: Based on distance, fuel type, and events
- **Cost Modeling**: Base operational costs + event penalties
- **Time Dilation**: Variable simulation speed control

## 🌐 API Integration

The simulator includes simulated API data for:
- Vessel tracking (ship positions, speeds, emissions)
- Aircraft monitoring (flights, routes, altitudes)
- Weather conditions (storms, wind, wave heights)

To integrate real APIs, modify these functions in `app.js`:
- `fetchVesselData()`
- `fetchAircraftData()`
- `fetchWeatherData()`

### Suggested Free APIs
- **Marine Traffic**: Ship tracking
- **OpenSky Network**: Aircraft data
- **OpenWeatherMap**: Weather conditions
- **AIS APIs**: Real-time vessel positions

## 🎨 Customization

### Add New Routes
Edit the `routes` object in `app.js`:
```javascript
const routes = {
    'your-route': {
        start: [lat, lng],
        end: [lat, lng],
        distance: kilometers,
        name: 'Display Name'
    }
};
```

### Add New Events
Extend the `eventTypes` object:
```javascript
const eventTypes = {
    'your-event': {
        name: '🎉 Event Name',
        delay: minutes,
        cost: dollars,
        emission: tons_CO2,
        speedReduction: 0.0-1.0,
        color: '#hexcolor'
    }
};
```

### Modify Fuel Factors
Adjust emission factors in `fuelFactors`:
```javascript
const fuelFactors = {
    'your-fuel': kg_CO2_per_km
};
```

## 📱 Responsive Design

The application is fully responsive and works on:
- Desktop browsers (recommended)
- Tablets
- Mobile devices (some features may be limited)

## 🎯 Educational Use

This simulator is perfect for:
- Environmental science education
- Logistics and supply chain training
- Maritime studies
- Climate change awareness
- Cost-benefit analysis exercises

## 🔧 Troubleshooting

### Map Not Loading
- Ensure internet connection (for OpenStreetMap tiles)
- Check browser console for errors
- Try refreshing the page

### Charts Not Displaying
- Verify Chart.js library is loaded (CDN link in HTML)
- Check browser console for JavaScript errors

### Simulation Not Starting
- Make sure a route is selected
- Check that all dependencies are loaded
- Try a different browser

## 📄 License

This project is open source and available for educational and commercial use.

## 🤝 Contributing

Feel free to:
- Add new routes
- Create additional event types
- Improve the UI/UX
- Integrate real-time APIs
- Add more detailed emission models

## 📞 Support

For issues or questions, please check the browser console for error messages and review the code comments in `app.js`.

---

**Enjoy simulating and learning about environmental impacts in global transportation! 🌍✈️🚢**
