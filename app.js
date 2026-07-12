// ============================================
// Environmental Impact Simulator - Main Application
// ============================================

// Global State
const state = {
    simulation: {
        isRunning: false,
        isPaused: false,
        timeSpeed: 1,
        startTime: null,
        elapsedTime: 0, // in seconds
        progress: 0, // 0-100%
    },
    route: {
        current: 'india-usa',
        path: [],
        totalDistance: 0, // km
        traveledDistance: 0,
    },
    vehicle: {
        type: 'ship',
        speed: 0, // knots or km/h
        cargoWeight: 50000, // tons
        fuelType: 'heavy-fuel',
    },
    emissions: {
        total: 0, // tons CO2
        base: 0,
        excess: 0,
        rate: 0, // tons per km
    },
    costs: {
        total: 0,
        base: 0,
        delay: 0,
        event: 0,
    },
    events: [],
    delays: {
        total: 0, // hours
    },
    map: null,
    markers: {
        start: null,
        end: null,
        vehicle: null,
        path: null,
        events: [],
    },
    charts: {
        emissions: null,
        cost: null,
    },
    animationFrame: null,
};

// Route Definitions
const routes = {
    'india-usa': {
        name: 'India → USA (East Coast)',
        start: [20.5937, 78.9629], // India center
        end: [40.7128, -74.0060], // New York
        waypoints: [
            [15.0, 60.0], // Arabian Sea
            [10.0, 45.0], // Horn of Africa
            [5.0, 10.0],  // Gulf of Guinea
            [10.0, -20.0], // Atlantic
            [25.0, -40.0], // Mid Atlantic
            [35.0, -60.0], // Approaching US
        ],
        distance: 18500, // km
        baseSpeed: 24, // knots for ship
    },
    'india-usa-west': {
        name: 'India → USA (West Coast)',
        start: [20.5937, 78.9629],
        end: [34.0522, -118.2437], // Los Angeles
        waypoints: [
            [15.0, 90.0], // Bay of Bengal
            [10.0, 110.0], // South China Sea
            [20.0, 130.0], // Pacific
            [30.0, 160.0], // Mid Pacific
            [35.0, -160.0], // Eastern Pacific
        ],
        distance: 16800,
        baseSpeed: 24,
    },
    'china-europe': {
        name: 'China → Europe',
        start: [31.2304, 121.4737], // Shanghai
        end: [51.5074, -0.1278], // London
        waypoints: [
            [20.0, 115.0], // South China Sea
            [5.0, 100.0],  // Strait of Malacca
            [10.0, 80.0],  // Indian Ocean
            [15.0, 50.0],  // Arabian Sea
            [30.0, 32.0],  // Suez Canal
            [40.0, 15.0],  // Mediterranean
        ],
        distance: 14200,
        baseSpeed: 24,
    },
};

// Event Definitions
const eventTypes = {
    storm: {
        name: '🌪 Storm',
        delay: 24,
        costMultiplier: 1.5,
        emissionIncrease: 50,
        description: 'Severe weather conditions causing delays and increased fuel consumption',
    },
    mechanical: {
        name: '⚙ Mechanical Fault',
        delay: 48,
        costMultiplier: 2.0,
        emissionIncrease: 30,
        description: 'Engine problems requiring repairs',
    },
    delay: {
        name: '⏰ Port Delay',
        delay: 36,
        costMultiplier: 1.3,
        emissionIncrease: 10,
        description: 'Waiting at port due to congestion',
    },
    piracy: {
        name: '☠ Piracy Threat',
        delay: 12,
        costMultiplier: 3.0,
        emissionIncrease: 40,
        description: 'Route deviation to avoid piracy zones',
    },
    'fuel-leak': {
        name: '💧 Fuel Leak',
        delay: 18,
        costMultiplier: 4.0,
        emissionIncrease: 100,
        description: 'Environmental hazard requiring immediate attention',
    },
};

// Fuel Emission Factors (kg CO2 per ton-km)
const emissionFactors = {
    'heavy-fuel': 0.015,
    'diesel': 0.012,
    'lng': 0.010,
    'biofuel': 0.005,
};

// Cost per day (USD)
const dailyCosts = {
    ship: 25000,
    airplane: 150000,
};

// Initialize Map
function initMap() {
    state.map = L.map('map').setView([20, 0], 2);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18,
    }).addTo(state.map);
    
    // Add click handler for adding events on path
    state.map.on('click', function(e) {
        if (state.simulation.isRunning && !state.simulation.isPaused) {
            showCustomEventModal(e.latlng);
        }
    });
}

// Draw Route Path
function drawRoute(routeKey) {
    const route = routes[routeKey];
    if (!route) return;
    
    // Clear existing markers
    if (state.markers.start) state.map.removeLayer(state.markers.start);
    if (state.markers.end) state.map.removeLayer(state.markers.end);
    if (state.markers.path) state.map.removeLayer(state.markers.path);
    
    // Create path coordinates
    const pathCoords = [route.start, ...route.waypoints, route.end];
    state.route.path = pathCoords;
    state.route.totalDistance = route.distance;
    
    // Draw path line
    state.markers.path = L.polyline(pathCoords, {
        color: '#3498db',
        weight: 4,
        opacity: 0.8,
        dashArray: '10, 10',
    }).addTo(state.map);
    
    // Add start marker
    state.markers.start = L.marker(route.start, {
        icon: L.divIcon({
            className: 'custom-icon',
            html: '<div style="background: #27ae60; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
        })
    }).addTo(state.map).bindPopup('Start Point');
    
    // Add end marker
    state.markers.end = L.marker(route.end, {
        icon: L.divIcon({
            className: 'custom-icon',
            html: '<div style="background: #e74c3c; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
        })
    }).addTo(state.map).bindPopup('Destination');
    
    // Fit map to show entire route
    state.map.fitBounds(state.markers.path.getBounds(), { padding: [50, 50] });
}

// Initialize Vehicle Marker
function initVehicleMarker() {
    if (state.markers.vehicle) {
        state.map.removeLayer(state.markers.vehicle);
    }
    
    const route = routes[state.route.current];
    const iconHtml = state.vehicle.type === 'ship' 
        ? '🚢' 
        : '✈️';
    
    state.markers.vehicle = L.marker(route.start, {
        icon: L.divIcon({
            className: 'vehicle-icon',
            html: `<div style="font-size: 30px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">${iconHtml}</div>`,
            iconSize: [40, 40],
        })
    }).addTo(state.map);
}

// Update Vehicle Position
function updateVehiclePosition(progress) {
    const route = routes[state.route.current];
    const pathCoords = state.route.path;
    
    if (pathCoords.length < 2) return;
    
    // Calculate position along the path
    const totalSegments = pathCoords.length - 1;
    const segmentProgress = progress / 100 * totalSegments;
    const currentSegment = Math.floor(segmentProgress);
    const segmentFraction = segmentProgress - currentSegment;
    
    if (currentSegment >= totalSegments) {
        // Reached destination
        state.markers.vehicle.setLatLng(pathCoords[pathCoords.length - 1]);
        return;
    }
    
    // Interpolate between points
    const start = pathCoords[currentSegment];
    const end = pathCoords[currentSegment + 1];
    
    const lat = start[0] + (end[0] - start[0]) * segmentFraction;
    const lng = start[1] + (end[1] - start[1]) * segmentFraction;
    
    state.markers.vehicle.setLatLng([lat, lng]);
    
    // Update traveled distance
    state.route.traveledDistance = (progress / 100) * state.route.totalDistance;
}

// Add Event Marker
function addEventMarker(latlng, eventType) {
    const eventDef = eventTypes[eventType] || eventTypes.custom;
    
    const marker = L.marker(latlng, {
        icon: L.divIcon({
            className: 'event-marker',
            html: '<div style="font-size: 24px;">⚠️</div>',
            iconSize: [30, 30],
        })
    }).addTo(state.map);
    
    marker.bindPopup(`<strong>${eventDef.name}</strong><br>${eventDef.description}`);
    state.markers.events.push(marker);
    
    return marker;
}

// Initialize Charts
function initCharts() {
    // Emissions Chart
    const emissionsCtx = document.getElementById('emissionsChart').getContext('2d');
    state.charts.emissions = new Chart(emissionsCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'CO₂ Emissions (tons)',
                data: [],
                borderColor: '#27ae60',
                backgroundColor: 'rgba(39, 174, 96, 0.1)',
                tension: 0.4,
                fill: true,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Cumulative CO₂ Emissions Over Time',
                },
                legend: {
                    display: true,
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Emissions (tons CO₂)',
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Time (hours)',
                    }
                }
            }
        }
    });
    
    // Cost Chart
    const costCtx = document.getElementById('costChart').getContext('2d');
    state.charts.cost = new Chart(costCtx, {
        type: 'bar',
        data: {
            labels: ['Base Cost', 'Delay Cost', 'Event Cost'],
            datasets: [{
                label: 'Cost Breakdown (USD)',
                data: [0, 0, 0],
                backgroundColor: [
                    'rgba(52, 152, 219, 0.7)',
                    'rgba(241, 196, 15, 0.7)',
                    'rgba(231, 76, 60, 0.7)',
                ],
                borderColor: [
                    'rgba(52, 152, 219, 1)',
                    'rgba(241, 196, 15, 1)',
                    'rgba(231, 76, 60, 1)',
                ],
                borderWidth: 2,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Cost Analysis',
                },
                legend: {
                    display: false,
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Cost (USD)',
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

// Update Charts
function updateCharts() {
    const hoursElapsed = state.simulation.elapsedTime / 3600;
    
    // Update emissions chart
    state.charts.emissions.data.labels.push(hoursElapsed.toFixed(1));
    state.charts.emissions.data.datasets[0].data.push(state.emissions.total);
    
    // Keep only last 50 data points
    if (state.charts.emissions.data.labels.length > 50) {
        state.charts.emissions.data.labels.shift();
        state.charts.emissions.data.datasets[0].data.shift();
    }
    
    state.charts.emissions.update('none');
    
    // Update cost chart
    state.charts.cost.data.datasets[0].data = [
        state.costs.base,
        state.costs.delay,
        state.costs.event,
    ];
    state.charts.cost.update();
}

// Format Time
function formatTime(seconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Calculate Emissions
function calculateEmissions(distance, emissionFactor, excessPercent = 0) {
    const cargoWeight = state.vehicle.cargoWeight;
    const baseEmissions = distance * cargoWeight * emissionFactor / 1000; // Convert to tons
    const excessEmissions = baseEmissions * (excessPercent / 100);
    return {
        base: baseEmissions,
        excess: excessEmissions,
        total: baseEmissions + excessEmissions,
    };
}

// Calculate Costs
function calculateCosts(timeHours, delayHours, eventCosts) {
    const dailyCost = dailyCosts[state.vehicle.type];
    const baseCost = timeHours * dailyCost / 24;
    const delayCost = delayHours * dailyCost / 24;
    return {
        base: baseCost,
        delay: delayCost,
        event: eventCosts,
        total: baseCost + delayCost + eventCosts,
    };
}

// Update Statistics Display
function updateStats() {
    // Distance
    document.getElementById('distanceTraveled').textContent = 
        `${Math.round(state.route.traveledDistance).toLocaleString()} km`;
    document.getElementById('remainingDistance').textContent = 
        `${Math.round(state.route.totalDistance - state.route.traveledDistance).toLocaleString()} km`;
    
    // Speed
    const speed = state.vehicle.speed.toFixed(1);
    const unit = state.vehicle.type === 'ship' ? 'knots' : 'km/h';
    document.getElementById('currentSpeedDisplay').textContent = `${speed} ${unit}`;
    
    // ETA
    const remainingDistance = state.route.totalDistance - state.route.traveledDistance;
    const speedKmH = state.vehicle.speed * (state.vehicle.type === 'ship' ? 1.852 : 1);
    const etaHours = remainingDistance / speedKmH;
    document.getElementById('etaDisplay').textContent = etaHours > 0 ? formatTime(etaHours * 3600) : 'Arrived';
    
    // Progress
    document.getElementById('progressPercent').textContent = `${state.simulation.progress.toFixed(1)}%`;
    document.getElementById('progressFill').style.width = `${state.simulation.progress}%`;
    
    // Time
    document.getElementById('elapsedTime').textContent = formatTime(state.simulation.elapsedTime);
    const estimatedTotal = state.simulation.elapsedTime + (etaHours * 3600);
    document.getElementById('estimatedTotal').textContent = formatTime(estimatedTotal);
    document.getElementById('delayTime').textContent = `${state.delays.total.toFixed(1)}h`;
    
    // Emissions
    document.getElementById('totalEmissions').textContent = `${state.emissions.total.toFixed(2)} tons`;
    document.getElementById('baseEmissions').textContent = `${state.emissions.base.toFixed(2)} tons`;
    document.getElementById('excessEmissions').textContent = `${state.emissions.excess.toFixed(2)} tons`;
    const efficiency = Math.max(0, 100 - (state.emissions.excess / state.emissions.base * 100));
    document.getElementById('efficiency').textContent = `${efficiency.toFixed(1)}%`;
    
    // Costs
    document.getElementById('totalCost').textContent = `$${Math.round(state.costs.total).toLocaleString()}`;
    document.getElementById('baseCost').textContent = `$${Math.round(state.costs.base).toLocaleString()}`;
    document.getElementById('delayCost').textContent = `$${Math.round(state.costs.delay).toLocaleString()}`;
    document.getElementById('eventCost').textContent = `$${Math.round(state.costs.event).toLocaleString()}`;
    
    // Status
    const statusEl = document.getElementById('statusText');
    if (state.simulation.isRunning) {
        if (state.simulation.isPaused) {
            statusEl.textContent = 'Paused';
            statusEl.className = 'status-paused';
        } else {
            statusEl.textContent = 'Running';
            statusEl.className = 'status-running';
        }
    } else {
        statusEl.textContent = state.simulation.progress >= 100 ? 'Completed' : 'Ready';
        statusEl.className = state.simulation.progress >= 100 ? 'status-completed' : '';
    }
}

// Update Events List
function updateEventsList() {
    const list = document.getElementById('eventsList');
    list.innerHTML = '';
    
    if (state.events.length === 0) {
        list.innerHTML = '<li class="no-events">No active events</li>';
        return;
    }
    
    state.events.forEach((event, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span><strong>${event.name}</strong> - ${event.description}</span>
            <button class="event-remove" onclick="removeEvent(${index})">Remove</button>
        `;
        list.appendChild(li);
    });
}

// Add Event
function addEvent(eventType, position = null) {
    const eventDef = eventTypes[eventType];
    if (!eventDef) return;
    
    const event = {
        id: Date.now(),
        type: eventType,
        name: eventDef.name,
        description: eventDef.description,
        delay: eventDef.delay,
        costMultiplier: eventDef.costMultiplier,
        emissionIncrease: eventDef.emissionIncrease,
        position: position,
        timestamp: state.simulation.elapsedTime,
    };
    
    state.events.push(event);
    state.delays.total += event.delay;
    
    // Calculate additional costs
    const additionalCost = dailyCosts[state.vehicle.type] * event.delay / 24 * event.costMultiplier;
    state.costs.event += additionalCost;
    
    // Add marker if position provided
    if (position) {
        addEventMarker(position, eventType);
    }
    
    updateEventsList();
    updateStats();
}

// Remove Event
function removeEvent(index) {
    const event = state.events[index];
    state.delays.total -= event.delay;
    const additionalCost = dailyCosts[state.vehicle.type] * event.delay / 24 * event.costMultiplier;
    state.costs.event -= additionalCost;
    
    state.events.splice(index, 1);
    
    // Remove marker
    if (state.markers.events[index]) {
        state.map.removeLayer(state.markers.events[index]);
        state.markers.events.splice(index, 1);
    }
    
    updateEventsList();
    updateStats();
}

// Show Custom Event Modal
function showCustomEventModal(position) {
    const modal = document.getElementById('eventModal');
    modal.classList.add('active');
    modal.dataset.position = JSON.stringify(position);
}

// Close Modal
function closeModal() {
    const modal = document.getElementById('eventModal');
    modal.classList.remove('active');
}

// Simulation Loop
function simulationLoop() {
    if (!state.simulation.isRunning || state.simulation.isPaused) return;
    
    const route = routes[state.route.current];
    const baseSpeedKnots = route.baseSpeed;
    const speedKnots = baseSpeedKnots;
    state.vehicle.speed = speedKnots;
    
    // Calculate progress increment based on time speed
    const speedKmH = speedKnots * 1.852;
    const timeIncrement = 1 * state.simulation.timeSpeed; // seconds
    const distanceIncrement = (speedKmH * timeIncrement) / 3600; // km
    
    // Apply event effects
    let effectiveDistance = distanceIncrement;
    let emissionExcess = 0;
    
    state.events.forEach(event => {
        // Reduce effective speed during events
        effectiveDistance *= (1 / event.costMultiplier);
        emissionExcess += event.emissionIncrease;
    });
    
    // Update progress
    const progressIncrement = (effectiveDistance / state.route.totalDistance) * 100;
    state.simulation.progress += progressIncrement;
    
    if (state.simulation.progress >= 100) {
        state.simulation.progress = 100;
        state.simulation.isRunning = false;
        state.simulation.isPaused = false;
    }
    
    // Update elapsed time
    state.simulation.elapsedTime += timeIncrement;
    
    // Update vehicle position
    updateVehiclePosition(state.simulation.progress);
    
    // Calculate and update emissions
    const emissionFactor = emissionFactors[state.vehicle.fuelType];
    const emissionsData = calculateEmissions(effectiveDistance, emissionFactor, emissionExcess);
    state.emissions.base += emissionsData.base;
    state.emissions.excess += emissionsData.excess;
    state.emissions.total += emissionsData.total;
    
    // Update stats
    updateStats();
    
    // Update charts periodically
    if (state.simulation.elapsedTime % 60 < timeIncrement) {
        updateCharts();
    }
    
    // Continue loop
    if (state.simulation.isRunning) {
        state.animationFrame = requestAnimationFrame(simulationLoop);
    }
}

// Start Simulation
function startSimulation() {
    if (state.simulation.isRunning) return;
    
    state.simulation.isRunning = true;
    state.simulation.isPaused = false;
    state.simulation.startTime = Date.now();
    
    initVehicleMarker();
    simulationLoop();
}

// Pause Simulation
function pauseSimulation() {
    state.simulation.isPaused = true;
    if (state.animationFrame) {
        cancelAnimationFrame(state.animationFrame);
    }
    updateStats();
}

// Reset Simulation
function resetSimulation() {
    state.simulation.isRunning = false;
    state.simulation.isPaused = false;
    state.simulation.elapsedTime = 0;
    state.simulation.progress = 0;
    
    state.emissions = { total: 0, base: 0, excess: 0, rate: 0 };
    state.costs = { total: 0, base: 0, delay: 0, event: 0 };
    state.events = [];
    state.delays.total = 0;
    state.route.traveledDistance = 0;
    
    // Clear markers
    state.markers.events.forEach(marker => state.map.removeLayer(marker));
    state.markers.events = [];
    if (state.markers.vehicle) {
        state.map.removeLayer(state.markers.vehicle);
        state.markers.vehicle = null;
    }
    
    // Clear charts
    state.charts.emissions.data.labels = [];
    state.charts.emissions.data.datasets[0].data = [];
    state.charts.emissions.update();
    state.charts.cost.data.datasets[0].data = [0, 0, 0];
    state.charts.cost.update();
    
    updateEventsList();
    updateStats();
}

// Fetch Live Vessel Data (Simulated - Free APIs would require authentication)
async function fetchVesselData() {
    const vesselsList = document.getElementById('vesselsList');
    vesselsList.innerHTML = '<p class="loading">Loading vessel data...</p>';
    
    try {
        // Using simulated data as free AIS APIs require authentication
        // In production, you could use: https://api.vesselfinder.com or similar
        const simulatedVessels = [
            {
                mmsi: '123456789',
                name: 'CARGO EXPRESS',
                type: 'Cargo Ship',
                lat: 20.5937,
                lng: 78.9629,
                speed: 18.5,
                course: 285,
                destination: 'NEW YORK',
                eta: '2024-01-15 14:30',
            },
            {
                mmsi: '987654321',
                name: 'OCEAN VOYAGER',
                type: 'Container Ship',
                lat: 35.6762,
                lng: 139.6503,
                speed: 22.3,
                course: 95,
                destination: 'LOS ANGELES',
                eta: '2024-01-18 08:00',
            },
            {
                mmsi: '456789123',
                name: 'PACIFIC TRADER',
                type: 'Bulk Carrier',
                lat: 51.5074,
                lng: -0.1278,
                speed: 15.7,
                course: 180,
                destination: 'SINGAPORE',
                eta: '2024-01-20 16:45',
            },
        ];
        
        vesselsList.innerHTML = '';
        simulatedVessels.forEach(vessel => {
            const item = document.createElement('div');
            item.className = 'data-item';
            item.innerHTML = `
                <h4>${vessel.name}</h4>
                <p>Type: <span class="highlight">${vessel.type}</span></p>
                <p>MMSI: ${vessel.mmsi}</p>
                <p>Speed: <span class="highlight">${vessel.speed} knots</span></p>
                <p>Course: ${vessel.course}°</p>
                <p>Destination: <span class="highlight">${vessel.destination}</span></p>
                <p>ETA: ${vessel.eta}</p>
            `;
            vesselsList.appendChild(item);
        });
        
        document.querySelector('#vesselsData .last-update').textContent = 
            `Last update: ${new Date().toLocaleTimeString()}`;
            
    } catch (error) {
        vesselsList.innerHTML = '<p>Error loading vessel data. Please try again.</p>';
        console.error('Error fetching vessel data:', error);
    }
}

// Fetch Live Aircraft Data (Simulated)
async function fetchAircraftData() {
    const aircraftList = document.getElementById('aircraftList');
    aircraftList.innerHTML = '<p class="loading">Loading aircraft data...</p>';
    
    try {
        // Using simulated data as free ADS-B APIs require authentication
        // In production, you could use: https://opensky-network.org/api
        const simulatedAircraft = [
            {
                icao: 'A1B2C3',
                callsign: 'UAL123',
                type: 'Boeing 777',
                lat: 40.7128,
                lng: -74.0060,
                altitude: 35000,
                speed: 480,
                heading: 90,
                origin: 'JFK',
                destination: 'LHR',
            },
            {
                icao: 'D4E5F6',
                callsign: 'DLH456',
                type: 'Airbus A350',
                lat: 51.5074,
                lng: 0.0,
                altitude: 38000,
                speed: 520,
                heading: 270,
                origin: 'LHR',
                destination: 'JFK',
            },
            {
                icao: 'G7H8I9',
                callsign: 'SIA789',
                type: 'Boeing 787',
                lat: 1.3521,
                lng: 103.8198,
                altitude: 40000,
                speed: 510,
                heading: 315,
                origin: 'SIN',
                destination: 'FRA',
            },
        ];
        
        aircraftList.innerHTML = '';
        simulatedAircraft.forEach(aircraft => {
            const item = document.createElement('div');
            item.className = 'data-item';
            item.innerHTML = `
                <h4>${aircraft.callsign}</h4>
                <p>Type: <span class="highlight">${aircraft.type}</span></p>
                <p>ICAO: ${aircraft.icao}</p>
                <p>Altitude: <span class="highlight">${aircraft.altitude} ft</span></p>
                <p>Speed: <span class="highlight">${aircraft.speed} km/h</span></p>
                <p>Heading: ${aircraft.heading}°</p>
                <p>Route: ${aircraft.origin} → ${aircraft.destination}</p>
            `;
            aircraftList.appendChild(item);
        });
        
        document.querySelector('#aircraftData .last-update').textContent = 
            `Last update: ${new Date().toLocaleTimeString()}`;
            
    } catch (error) {
        aircraftList.innerHTML = '<p>Error loading aircraft data. Please try again.</p>';
        console.error('Error fetching aircraft data:', error);
    }
}

// Fetch Weather Data (Simulated)
async function fetchWeatherData() {
    const weatherList = document.getElementById('weatherList');
    weatherList.innerHTML = '<p class="loading">Loading weather data...</p>';
    
    try {
        // Simulated maritime weather data
        // In production, you could use: https://openweathermap.org/api
        const simulatedWeather = [
            {
                location: 'Arabian Sea',
                condition: 'Storm Warning',
                windSpeed: 65,
                waveHeight: 8.5,
                visibility: 2,
                alert: 'High',
            },
            {
                location: 'North Atlantic',
                condition: 'Rough Seas',
                windSpeed: 45,
                waveHeight: 5.2,
                visibility: 5,
                alert: 'Medium',
            },
            {
                location: 'Pacific Ocean',
                condition: 'Clear',
                windSpeed: 15,
                waveHeight: 1.8,
                visibility: 20,
                alert: 'Low',
            },
            {
                location: 'Mediterranean',
                condition: 'Moderate',
                windSpeed: 25,
                waveHeight: 2.5,
                visibility: 12,
                alert: 'Low',
            },
        ];
        
        weatherList.innerHTML = '';
        simulatedWeather.forEach(weather => {
            const item = document.createElement('div');
            item.className = 'data-item';
            const alertClass = weather.alert === 'High' ? 'color: #e74c3c;' : 
                              weather.alert === 'Medium' ? 'color: #f39c12;' : 'color: #27ae60;';
            item.innerHTML = `
                <h4>${weather.location}</h4>
                <p>Condition: <span class="highlight">${weather.condition}</span></p>
                <p>Wind Speed: ${weather.windSpeed} km/h</p>
                <p>Wave Height: ${weather.waveHeight} m</p>
                <p>Visibility: ${weather.visibility} km</p>
                <p style="${alertClass}">Alert Level: ${weather.alert}</p>
            `;
            weatherList.appendChild(item);
        });
        
        document.querySelector('#weatherData .last-update').textContent = 
            `Last update: ${new Date().toLocaleTimeString()}`;
            
    } catch (error) {
        weatherList.innerHTML = '<p>Error loading weather data. Please try again.</p>';
        console.error('Error fetching weather data:', error);
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Initialize map
    initMap();
    
    // Draw initial route
    drawRoute('india-usa');
    
    // Initialize charts
    initCharts();
    
    // Initial stats update
    updateStats();
    
    // Load initial data
    fetchVesselData();
    fetchAircraftData();
    fetchWeatherData();
    
    // Vehicle type change
    document.getElementById('vehicleType').addEventListener('change', function(e) {
        state.vehicle.type = e.target.value;
        const route = routes[state.route.current];
        state.vehicle.speed = e.target.value === 'ship' ? route.baseSpeed : 800;
        updateStats();
    });
    
    // Route change
    document.getElementById('routeSelect').addEventListener('change', function(e) {
        state.route.current = e.target.value;
        if (e.target.value !== 'custom') {
            drawRoute(e.target.value);
            resetSimulation();
        }
    });
    
    // Cargo weight change
    document.getElementById('cargoWeight').addEventListener('input', function(e) {
        state.vehicle.cargoWeight = parseInt(e.target.value);
    });
    
    // Fuel type change
    document.getElementById('fuelType').addEventListener('change', function(e) {
        state.vehicle.fuelType = e.target.value;
    });
    
    // Speed buttons
    document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            state.simulation.timeSpeed = parseInt(this.dataset.speed);
            document.getElementById('currentSpeed').textContent = `Current: ${state.simulation.timeSpeed}x`;
        });
    });
    
    // Set default speed button active
    document.querySelector('[data-speed="1"]').classList.add('active');
    
    // Simulation control buttons
    document.getElementById('startSim').addEventListener('click', startSimulation);
    document.getElementById('pauseSim').addEventListener('click', pauseSimulation);
    document.getElementById('resetSim').addEventListener('click', resetSimulation);
    
    // Event buttons
    document.querySelectorAll('.event-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const eventType = this.dataset.event;
            if (eventType === 'custom') {
                showCustomEventModal(null);
            } else {
                // Add event at current vehicle position or route start
                const position = state.markers.vehicle ? 
                    state.markers.vehicle.getLatLng() : 
                    routes[state.route.current].start;
                addEvent(eventType, position);
            }
        });
    });
    
    // Custom event form
    document.getElementById('customEventForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const positionStr = document.getElementById('eventModal').dataset.position;
        const position = positionStr ? JSON.parse(positionStr) : null;
        
        const customEvent = {
            name: document.getElementById('eventName').value,
            delay: parseInt(document.getElementById('eventDelay').value),
            costMultiplier: 1 + (parseInt(document.getElementById('eventCost').value) / 100000),
            emissionIncrease: parseInt(document.getElementById('eventEmission').value),
            description: 'Custom event added by user',
        };
        
        const eventId = 'custom-' + Date.now();
        eventTypes[eventId] = customEvent;
        
        addEvent(eventId, position);
        closeModal();
        
        // Reset form
        this.reset();
    });
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.data-tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(`${this.dataset.tab}Data`).classList.add('active');
        });
    });
    
    // Refresh buttons
    document.getElementById('refreshVessels').addEventListener('click', fetchVesselData);
    document.getElementById('refreshAircraft').addEventListener('click', fetchAircraftData);
    document.getElementById('refreshWeather').addEventListener('click', fetchWeatherData);
    
    // Auto-refresh data every 30 seconds
    setInterval(() => {
        fetchVesselData();
        fetchAircraftData();
        fetchWeatherData();
    }, 30000);
});

// Expose functions for global access
window.closeModal = closeModal;
window.removeEvent = removeEvent;
