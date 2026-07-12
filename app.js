// Global Variables
let map;
let shipMarker;
let pathLine;
let simulationInterval;
let isRunning = false;
let isPaused = false;
let timeSpeed = 1;
let progress = 0;
let totalDistance = 0;
let distanceTraveled = 0;
let elapsedTime = 0; // in minutes
let totalCost = 0;
let totalEmissions = 0;
let currentSpeed = 0;
let baseSpeed = 0;
let efficiency = 100;
let activeEvents = [];
let emissionsData = [];
let costData = [];
let emissionsChart, costChart;

// Route configurations
const routes = {
    'india-usa-east': {
        start: [22.5937, 88.2642], // Kolkata, India
        end: [40.7128, -74.0060], // New York, USA
        distance: 15500,
        name: 'India → USA (East Coast)'
    },
    'india-usa-west': {
        start: [22.5937, 88.2642], // Kolkata, India
        end: [37.7749, -122.4194], // San Francisco, USA
        distance: 13800,
        name: 'India → USA (West Coast)'
    },
    'china-europe': {
        start: [31.2304, 121.4737], // Shanghai, China
        end: [51.5074, -0.1278], // London, Europe
        distance: 19000,
        name: 'China → Europe'
    },
    'uae-brazil': {
        start: [25.2048, 55.2708], // Dubai, UAE
        end: [-23.5505, -46.6333], // São Paulo, Brazil
        distance: 11500,
        name: 'UAE → Brazil'
    }
};

// Fuel emission factors (kg CO2 per km)
const fuelFactors = {
    'hfo': 0.025,
    'diesel': 0.020,
    'lng': 0.015,
    'biofuel': 0.005
};

// Speed settings (knots)
const transportSpeeds = {
    'ship': 20,
    'airplane': 500
};

// Event definitions
const eventTypes = {
    'storm': {
        name: '🌪️ Storm',
        delay: 120, // minutes
        cost: 15000,
        emission: 50,
        speedReduction: 0.3,
        color: '#00d9ff'
    },
    'mechanical': {
        name: '🔧 Mechanical Fault',
        delay: 240,
        cost: 50000,
        emission: 20,
        speedReduction: 0.5,
        color: '#ffa500'
    },
    'delay': {
        name: '⏰ Port Delay',
        delay: 480,
        cost: 25000,
        emission: 10,
        speedReduction: 0,
        color: '#ff6b6b'
    },
    'piracy': {
        name: '☠️ Piracy Threat',
        delay: 360,
        cost: 100000,
        emission: 30,
        speedReduction: 0.4,
        color: '#9b59b6'
    },
    'leak': {
        name: '🛢️ Fuel Leak',
        delay: 60,
        cost: 75000,
        emission: 200,
        speedReduction: 0.2,
        color: '#2ecc71'
    },
    'traffic': {
        name: '🚦 Traffic Congestion',
        delay: 90,
        cost: 8000,
        emission: 25,
        speedReduction: 0.6,
        color: '#f39c12'
    }
};

// Initialize Map
function initMap() {
    const selectedRoute = document.getElementById('routeSelect').value;
    const route = routes[selectedRoute];
    
    map = L.map('map').setView([20, 0], 2);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    
    // Add markers
    const startIcon = L.divIcon({
        html: '<div style="background: #00ff88; width: 15px; height: 15px; border-radius: 50%; border: 3px solid #fff;"></div>',
        className: 'start-marker'
    });
    
    const endIcon = L.divIcon({
        html: '<div style="background: #ff6b6b; width: 15px; height: 15px; border-radius: 50%; border: 3px solid #fff;"></div>',
        className: 'end-marker'
    });
    
    L.marker(route.start, { icon: startIcon }).addTo(map).bindPopup('Start Point');
    L.marker(route.end, { icon: endIcon }).addTo(map).bindPopup('Destination');
    
    // Draw path
    const latlngs = calculatePath(route.start, route.end);
    pathLine = L.polyline(latlngs, {
        color: '#00d9ff',
        weight: 3,
        opacity: 0.7,
        dashArray: '10, 10'
    }).addTo(map);
    
    // Add ship marker
    const shipIcon = L.divIcon({
        html: '<div style="font-size: 24px;">🚢</div>',
        className: 'ship-marker'
    });
    
    shipMarker = L.marker(route.start, { icon: shipIcon }).addTo(map);
    
    // Add click event to path for adding events
    pathLine.on('click', function(e) {
        if (isRunning && !isPaused) {
            addRandomEventAtLocation(e.latlng);
        }
    });
    
    // Fit map to show entire route
    map.fitBounds(pathLine.getBounds(), { padding: [50, 50] });
}

// Calculate great circle path
function calculatePath(start, end) {
    const points = [];
    const numPoints = 100;
    
    for (let i = 0; i <= numPoints; i++) {
        const fraction = i / numPoints;
        const lat = start[0] + (end[0] - start[0]) * fraction;
        const lng = start[1] + (end[1] - start[1]) * fraction;
        points.push([lat, lng]);
    }
    
    return points;
}

// Initialize Charts
function initCharts() {
    const emissionsCtx = document.getElementById('emissionsChart').getContext('2d');
    const costCtx = document.getElementById('costChart').getContext('2d');
    
    emissionsChart = new Chart(emissionsCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'CO₂ Emissions (tons)',
                data: [],
                borderColor: '#00ff88',
                backgroundColor: 'rgba(0, 255, 136, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#fff' }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                }
            }
        }
    });
    
    costChart = new Chart(costCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Cost ($)',
                data: [],
                borderColor: '#00d9ff',
                backgroundColor: 'rgba(0, 217, 255, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#fff' }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                },
                y: {
                    ticks: { color: '#aaa' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                }
            }
        }
    });
}

// Start Simulation
function startSimulation() {
    if (isRunning) return;
    
    isRunning = true;
    isPaused = false;
    
    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    
    const selectedRoute = document.getElementById('routeSelect').value;
    const route = routes[selectedRoute];
    const transportMode = document.getElementById('transportMode').value;
    
    totalDistance = route.distance;
    baseSpeed = transportSpeeds[transportMode];
    currentSpeed = baseSpeed;
    
    // Update ship icon based on mode
    const iconHtml = transportMode === 'ship' ? '🚢' : '✈️';
    shipMarker.setIcon(L.divIcon({
        html: `<div style="font-size: 24px;">${iconHtml}</div>`,
        className: 'vehicle-marker'
    }));
    
    log('Simulation started! ' + route.name, 'success');
    
    simulationInterval = setInterval(updateSimulation, 100);
}

// Pause Simulation
function pauseSimulation() {
    isPaused = !isPaused;
    
    if (isPaused) {
        document.getElementById('pauseBtn').textContent = '▶️ Resume';
        log('Simulation paused', 'warning');
    } else {
        document.getElementById('pauseBtn').textContent = '⏸️ Pause';
        log('Simulation resumed', 'info');
    }
}

// Reset Simulation
function resetSimulation() {
    clearInterval(simulationInterval);
    isRunning = false;
    isPaused = false;
    progress = 0;
    distanceTraveled = 0;
    elapsedTime = 0;
    totalCost = 0;
    totalEmissions = 0;
    currentSpeed = 0;
    efficiency = 100;
    activeEvents = [];
    emissionsData = [];
    costData = [];
    
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('pauseBtn').textContent = '⏸️ Pause';
    
    // Reset UI
    document.getElementById('progressFill').style.width = '0%';
    document.getElementById('progressPercent').textContent = '0%';
    document.getElementById('distanceTraveled').textContent = '0 km';
    updateStats();
    updateEventsList();
    
    // Reset charts
    emissionsChart.data.labels = [];
    emissionsChart.data.datasets[0].data = [];
    emissionsChart.update();
    costChart.data.labels = [];
    costChart.data.datasets[0].data = [];
    costChart.update();
    
    // Reset map position
    const selectedRoute = document.getElementById('routeSelect').value;
    const route = routes[selectedRoute];
    shipMarker.setLatLng(route.start);
    
    log('Simulation reset', 'info');
}

// Update Simulation
function updateSimulation() {
    if (isPaused || progress >= 100) return;
    
    const fuelType = document.getElementById('fuelType').value;
    const emissionFactor = fuelFactors[fuelType];
    
    // Calculate movement
    const timeStep = (timeSpeed * 1) / 60; // hours
    const distanceStep = (currentSpeed * 1.852 * timeStep); // km (knots to km/h)
    
    distanceTraveled += distanceStep;
    elapsedTime += timeStep * 60; // minutes
    
    // Calculate emissions
    const emissionStep = (distanceStep * emissionFactor) / 1000; // tons
    totalEmissions += emissionStep;
    
    // Calculate cost (base cost + event costs)
    const baseCostPerKm = document.getElementById('transportMode').value === 'ship' ? 50 : 500;
    const costStep = distanceStep * baseCostPerKm;
    totalCost += costStep;
    
    // Update progress
    progress = (distanceTraveled / totalDistance) * 100;
    if (progress > 100) progress = 100;
    
    // Update map position
    const selectedRoute = document.getElementById('routeSelect').value;
    const route = routes[selectedRoute];
    const newPosition = getPositionAlongPath(route.start, route.end, progress / 100);
    shipMarker.setLatLng(newPosition);
    
    // Update UI
    updateUI();
    
    // Check if complete
    if (progress >= 100) {
        completeSimulation();
    }
}

// Get position along path
function getPositionAlongPath(start, end, fraction) {
    const lat = start[0] + (end[0] - start[0]) * fraction;
    const lng = start[1] + (end[1] - start[1]) * fraction;
    return [lat, lng];
}

// Update UI
function updateUI() {
    // Progress bar
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressPercent').textContent = progress.toFixed(1) + '%';
    document.getElementById('distanceTraveled').textContent = Math.round(distanceTraveled) + ' km';
    document.getElementById('totalDistance').textContent = totalDistance + ' km';
    
    // Update stats
    updateStats();
    
    // Update charts (every 10 updates)
    if (Math.floor(elapsedTime) % 10 === 0) {
        updateCharts();
    }
}

// Update Statistics
function updateStats() {
    document.getElementById('totalCost').textContent = '$' + Math.round(totalCost).toLocaleString();
    document.getElementById('totalEmissions').textContent = totalEmissions.toFixed(2) + ' tons';
    document.getElementById('elapsedTime').textContent = formatTime(elapsedTime);
    document.getElementById('currentSpeed').textContent = currentSpeed.toFixed(1) + ' knots';
    document.getElementById('efficiency').textContent = efficiency.toFixed(1) + '%';
    
    // Calculate ETA
    const remainingDistance = totalDistance - distanceTraveled;
    const remainingTime = remainingDistance / (currentSpeed * 1.852); // hours
    const eta = new Date();
    eta.setMinutes(eta.getMinutes() + remainingTime * 60);
    document.getElementById('eta').textContent = eta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Format time
function formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    return `${hours}h ${mins}m`;
}

// Update Charts
function updateCharts() {
    const label = formatTime(elapsedTime);
    
    emissionsChart.data.labels.push(label);
    emissionsChart.data.datasets[0].data.push(totalEmissions.toFixed(2));
    
    costChart.data.labels.push(label);
    costChart.data.datasets[0].data.push(Math.round(totalCost));
    
    // Keep only last 20 points
    if (emissionsChart.data.labels.length > 20) {
        emissionsChart.data.labels.shift();
        emissionsChart.data.datasets[0].data.shift();
        costChart.data.labels.shift();
        costChart.data.datasets[0].data.shift();
    }
    
    emissionsChart.update();
    costChart.update();
}

// Complete Simulation
function completeSimulation() {
    clearInterval(simulationInterval);
    isRunning = false;
    
    log('🎉 Simulation completed!', 'success');
    log(`Total Distance: ${totalDistance} km`, 'info');
    log(`Total Time: ${formatTime(elapsedTime)}`, 'info');
    log(`Total Cost: $${Math.round(totalCost).toLocaleString()}`, 'info');
    log(`Total Emissions: ${totalEmissions.toFixed(2)} tons CO₂`, 'warning');
    
    document.getElementById('pauseBtn').disabled = true;
}

// Add Event
function addEvent(eventType) {
    if (!isRunning || isPaused) {
        log('Please start the simulation first!', 'error');
        return;
    }
    
    const event = eventTypes[eventType];
    applyEvent(event);
}

// Apply Event
function applyEvent(event) {
    activeEvents.push({
        ...event,
        timestamp: elapsedTime,
        id: Date.now()
    });
    
    // Apply effects
    totalCost += event.cost;
    totalEmissions += event.emission;
    elapsedTime += event.delay;
    
    if (event.speedReduction > 0) {
        currentSpeed = baseSpeed * (1 - event.speedReduction);
        efficiency -= event.speedReduction * 50;
    }
    
    log(`${event.name} occurred! Cost: $${event.cost}, Emissions: +${event.emission} tons`, 'warning');
    
    updateEventsList();
    updateStats();
    
    // Visual effect on map
    const flashCircle = L.circle(shipMarker.getLatLng(), {
        radius: 50000,
        color: event.color,
        fillColor: event.color,
        fillOpacity: 0.5,
        weight: 2
    }).addTo(map);
    
    setTimeout(() => {
        map.removeLayer(flashCircle);
    }, 2000);
}

// Add Random Event at Location
function addRandomEventAtLocation(latlng) {
    const eventKeys = Object.keys(eventTypes);
    const randomKey = eventKeys[Math.floor(Math.random() * eventKeys.length)];
    const event = eventTypes[randomKey];
    
    log(`Event triggered at location: ${event.name}`, 'info');
    applyEvent(event);
}

// Add Custom Event
function addCustomEvent() {
    const name = document.getElementById('customEventName').value;
    const delay = parseFloat(document.getElementById('customDelay').value) || 0;
    const cost = parseFloat(document.getElementById('customCost').value) || 0;
    const emission = parseFloat(document.getElementById('customEmission').value) || 0;
    
    if (!name) {
        log('Please enter an event name!', 'error');
        return;
    }
    
    const customEvent = {
        name: '📝 ' + name,
        delay: delay * 60, // convert hours to minutes
        cost: cost,
        emission: emission,
        speedReduction: 0.2,
        color: '#9b59b6'
    };
    
    applyEvent(customEvent);
    
    // Clear form
    document.getElementById('customEventName').value = '';
    document.getElementById('customDelay').value = '';
    document.getElementById('customCost').value = '';
    document.getElementById('customEmission').value = '';
}

// Update Events List
function updateEventsList() {
    const container = document.getElementById('eventsList');
    container.innerHTML = '';
    
    activeEvents.forEach(event => {
        const div = document.createElement('div');
        div.className = 'event-item';
        div.style.borderLeftColor = event.color;
        div.innerHTML = `
            <strong>${event.name}</strong><br>
            <small>Time: ${formatTime(event.timestamp)} | Cost: $${event.cost.toLocaleString()} | CO₂: +${event.emission} tons</small>
        `;
        container.appendChild(div);
    });
}

// Set Speed
function setSpeed(speed) {
    timeSpeed = speed;
    document.getElementById('speedValue').textContent = speed + 'x';
    document.getElementById('timeSpeed').value = speed;
    log(`Time speed set to ${speed}x`, 'info');
}

// Time Speed Slider
document.getElementById('timeSpeed').addEventListener('input', function() {
    timeSpeed = parseInt(this.value);
    document.getElementById('speedValue').textContent = timeSpeed + 'x';
});

// Log Function
function log(message, type = 'info') {
    const container = document.getElementById('simulationLog');
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    container.insertBefore(entry, container.firstChild);
    
    // Limit log entries
    while (container.children.length > 50) {
        container.removeChild(container.lastChild);
    }
}

// Show Tab
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.getElementById(tabName + 'Tab').classList.add('active');
    event.target.classList.add('active');
}

// Fetch Live Data (Simulated)
function fetchVesselData() {
    const vessels = [
        { name: 'EVER GIVEN', type: 'Container Ship', speed: '18.5 kn', location: 'Indian Ocean', emissions: '45.2 tons/day' },
        { name: 'MSC GÜLSÜN', type: 'Container Ship', speed: '22.1 kn', location: 'Pacific Ocean', emissions: '52.8 tons/day' },
        { name: 'HARMONY OF SEAS', type: 'Cruise Ship', speed: '20.3 kn', location: 'Caribbean Sea', emissions: '120.5 tons/day' },
        { name: 'MAERSK ESSEX', type: 'Tanker', speed: '15.7 kn', location: 'Arabian Sea', emissions: '38.4 tons/day' },
        { name: 'CMA CGM ANTOINE DE SAINT EXUPERY', type: 'Container Ship', speed: '19.8 kn', location: 'Atlantic Ocean', emissions: '48.9 tons/day' }
    ];
    
    const container = document.getElementById('vesselsData');
    container.innerHTML = vessels.map(v => `
        <div class="data-item">
            <h4>${v.name}</h4>
            <p>Type: ${v.type} | Speed: ${v.speed}</p>
            <p>Location: ${v.location}</p>
            <p>Daily Emissions: ${v.emissions}</p>
        </div>
    `).join('');
}

function fetchAircraftData() {
    const aircraft = [
        { flight: 'AI131', type: 'Boeing 777-300ER', speed: '560 kn', altitude: '38,000 ft', route: 'DEL-JFK', emissions: '12.5 tons/flight' },
        { flight: 'EK201', type: 'Airbus A380', speed: '540 kn', altitude: '41,000 ft', route: 'DXB-LHR', emissions: '25.8 tons/flight' },
        { flight: 'SQ22', type: 'Airbus A350-900ULR', speed: '520 kn', altitude: '39,000 ft', route: 'SIN-EWR', emissions: '18.2 tons/flight' },
        { flight: 'QF9', type: 'Boeing 787-9', speed: '550 kn', altitude: '40,000 ft', route: 'PER-LHR', emissions: '15.6 tons/flight' },
        { flight: 'LH400', type: 'Boeing 747-8', speed: '530 kn', altitude: '37,000 ft', route: 'FRA-JFK', emissions: '22.4 tons/flight' }
    ];
    
    const container = document.getElementById('aircraftData');
    container.innerHTML = aircraft.map(a => `
        <div class="data-item">
            <h4>Flight ${a.flight}</h4>
            <p>Aircraft: ${a.type} | Speed: ${a.speed}</p>
            <p>Altitude: ${a.altitude} | Route: ${a.route}</p>
            <p>Emissions: ${a.emissions}</p>
        </div>
    `).join('');
}

function fetchWeatherData() {
    const weather = [
        { location: 'North Atlantic', condition: 'Storm Warning', wind: '65 kn', waves: '8-10m', impact: 'High delay risk' },
        { location: 'Indian Ocean', condition: 'Clear', wind: '15 kn', waves: '1-2m', impact: 'Normal operations' },
        { location: 'Pacific Ocean', condition: 'Moderate Rain', wind: '30 kn', waves: '3-4m', impact: 'Minor delays' },
        { location: 'Arabian Sea', condition: 'Heavy Fog', wind: '10 kn', waves: '1m', impact: 'Reduced visibility' },
        { location: 'Caribbean Sea', condition: 'Hurricane Watch', wind: '85 kn', waves: '12-15m', impact: 'Route closure' }
    ];
    
    const container = document.getElementById('weatherData');
    container.innerHTML = weather.map(w => `
        <div class="data-item">
            <h4>${w.location}</h4>
            <p>Condition: ${w.condition}</p>
            <p>Wind: ${w.wind} | Waves: ${w.waves}</p>
            <p>Impact: ${w.impact}</p>
        </div>
    `).join('');
}

// Update live data periodically
setInterval(() => {
    fetchVesselData();
    fetchAircraftData();
    fetchWeatherData();
}, 10000);

// Initialize on load
window.onload = function() {
    initMap();
    initCharts();
    fetchVesselData();
    fetchAircraftData();
    fetchWeatherData();
    log('Environmental Impact Simulator loaded successfully!', 'success');
    log('Select a route and click "Start Simulation" to begin.', 'info');
};

// Handle route change
document.getElementById('routeSelect').addEventListener('change', function() {
    if (!isRunning) {
        map.remove();
        initMap();
    }
});

// Handle transport mode change
document.getElementById('transportMode').addEventListener('change', function() {
    const mode = this.value;
    const iconHtml = mode === 'ship' ? '🚢' : '✈️';
    
    if (shipMarker) {
        shipMarker.setIcon(L.divIcon({
            html: `<div style="font-size: 24px;">${iconHtml}</div>`,
            className: 'vehicle-marker'
        }));
    }
});
