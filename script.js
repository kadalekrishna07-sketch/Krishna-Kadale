 // --- Global Constants ---
const ANIMATE_CLASS = 'is-visible';

// --- LEAFLET MAP & AI SIMULATION SETUP ---
const activateGpsBtn = document.getElementById('activate-gps-btn');
const mapPlaceholder = document.getElementById('map-placeholder');
const guidanceOutput = document.getElementById('guidance-output');
const reportForm = document.getElementById('disaster-report-form'); 
const reportMessage = document.getElementById('report-message'); 

// Placeholder coordinates (Used only if Geolocation fails, near Mumbai)
let CURRENT_LOCATION = [19.0760, 72.8777]; 
// Simulated Safe Zone/Shelter location
const SAFE_ZONE_LOCATION = [19.1298, 72.8680]; 

let disasterMap = null;

const simulatedGuidance = [
    "✅ **Step 1: Location Locked.** Current position analyzed against flood data and structural risk reports.",
    "⚠️ **Step 2: Hazard Alert.** Route A is compromised (flooded bridge). Route B is prioritized.",
    "➡️ **Step 3: Immediate Instruction.** Proceed EAST 500 meters to the main road (NH-44).",
    "🏠 **Step 4: Safe Point.** Turn NORTH. The nearest designated shelter (Community Hall) is 1.2 km away. Continue until you see NDRF personnel.",
    "🚨 **Step 5: Alert Status.** Share this route with your emergency contacts. Stay calm and follow the road mapping instructions carefully."
];


// --- MAP INITIALIZATION & GEOLOCATION ---

/**
 * Handles Geolocation errors (denied permission, timeout, etc.)
 */
function onLocationError(error) {
    let message;
    switch(error.code) {
        case error.PERMISSION_DENIED:
            message = "⚠️ Location access denied by the user. Using default simulated location.";
            break;
        case error.POSITION_UNAVAILABLE:
            message = "⚠️ Location information is unavailable. Using default simulated location.";
            break;
        case error.TIMEOUT:
            message = "⚠️ The request to get user location timed out. Using default simulated location.";
            break;
        default:
            message = "⚠️ An unknown error occurred while fetching location. Using default simulated location.";
            break;
    }
    console.error(message, error);
    guidanceOutput.innerHTML += `<p style="color:red; margin-top: 10px;">${message}</p>`;
    // Proceed with map initialization using default coordinates
    initializeMap(CURRENT_LOCATION); 
}

/**
 * Handles successful Geolocation retrieval.
 */
function onLocationSuccess(position) {
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    // Update global CURRENT_LOCATION with real user data
    CURRENT_LOCATION = [lat, lon];
    
    guidanceOutput.innerHTML = `<p style="color:lightgreen;">✅ **Location Found:** Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}</p>`;
    initializeMap(CURRENT_LOCATION);
}

/**
 * Requests user location using the HTML5 Geolocation API.
 */
function requestUserLocation() {
    // Check if Geolocation is supported by the browser
    if (!("geolocation" in navigator)) {
        guidanceOutput.innerHTML = '<p style="color:red;">Geolocation is not supported by your browser. Using simulated location.</p>';
        initializeMap(CURRENT_LOCATION);
        return;
    }

    // Attempt to get the current position
    guidanceOutput.innerHTML = '<p>🌐 **Requesting Location Permission...**</p>';
    navigator.geolocation.getCurrentPosition(onLocationSuccess, onLocationError, {
        enableHighAccuracy: true,
        timeout: 10000, // 10 seconds timeout
        maximumAge: 0 // Force fresh location
    });
}

/**
 * Initializes and displays the Leaflet map based on the provided coordinates.
 */
function initializeMap(userCoords) {
    // Clear initial text/elements from the placeholder
    mapPlaceholder.innerHTML = ''; 

    // Initialize map centered at the current location with zoom 13
    if (disasterMap) {
        disasterMap.remove(); // Remove existing map instance if restarting
    }
    disasterMap = L.map('map-placeholder').setView(userCoords, 13); 

    // --- MAP SOURCE: CartoDB Positron (Minimalist Light Map) ---
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
	    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
	    subdomains: 'abcd',
	    maxZoom: 19
    }).addTo(disasterMap);
    // --- END MAP SOURCE ---

    // Add marker for current user location
    // ...existing code...
    L.marker(CURRENT_LOCATION).addTo(disasterMap)
        .bindPopup('Your Current Location (User)').openPopup();

    L.marker(SAFE_ZONE_LOCATION, {
        icon: L.icon({
            iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0icmVkIj48cGF0aCBkPSJNNiAxNmw2LTQgNiA0di0xMmE0IDQgMCAwMC00LTRhMiAyIDAgMDEtNCAwIDEgMSAwIDAwLS43NzQtLjc3NC0yIDIgMCAwMDAtLjI3QzYuNjMzLjk1IDcuMTM1IDIgMTIgMnMzLjM3OSAyLjM5MiAzLjQ4NiA1LjA1NmMtLjM1NS40MTUtLjY1NS43ODMtLjg3NSAxLjAyNGE0LjI3MyA0LjI3MyAwIDAwLS41NDEuNTY4bC0uMzA1LjM1NWE1IDUgMCAwMS0xLjQ0OSAxLjI0Nmw2IDQuMjY2LTYgMy4yNjYtNi00LjI2NnogTTE2IDEwLjY1NWwtNCAzLjI2Ni00LTMuMjY2VjExLjM0NmMtLjA1OS0uMTg4LS4wNzgtLjM4Mi0uMDc4LS41NjkgMC0uNDk5LjExMy0uOTg4LjMzNC0xLjM0LjA3Ny0uMTI2LjE2Mi0uMjUyLjI1MS0uMzc0bC4xNjItLjE4LjE3OS0uMTg4LjIwNy0uMTg4LjE1My0uMTMzLjI1Mi0uMjEzLjE5NC0uMTQ0LjI1Mi0uMTc3LjI0My0uMTczLjI5Ny0uMTYyLjMxNi0uMTI3LjMxNi0uMDguMzY1LS4xMDYuNDEyLS4wOTguNDY3LS4wNzMuNDcyLS4wMTguNDg5LjA4LjUyNy4xODcuNTU1LjMwNS42MTIuNDQyLjY2OS42MTIuNzg5LjgyLjkwOC45OTcuOTg1IDEuMDc5LjkyMSAxLjE1LjgyNiAxLjIyMi43NTVsLjE2My4yNTIuMjIyLjI3Mi4xMzcuMjA2LjIxMi4yOTkuMTgyLjI2NS4yMDYuMzU1LjE3NC4zMTcuMTUzLjI4My4xMy4yNzEuMDUuMjQ4LjAxMy4yNDktLjAyNy4yNDktLjA5My4yNDctLjE1NC4yMzMtLjIyMS4yMjMtLjI4OC4xODktLjMzNS4xMy0uMzcuMTQ0LS40MTIuMTE0LS40NTUuMDY2LS40OTcuMDE3LS41My0uMDI3LS41NTktLjA3NC0uNTg5LS4xMjEtLjYwNS0uMTU2LS42My0uMjItLjYzMi0uMjU1LS42NjktLjMzMi0uNzA2LS4zNjktLjc2My0uNDI0LS43OTktLjQ0Mi0uODI3LS41MDItLjg3Ni0uNTQ4LS45MTQtLjYtLjk2My0uNjYtMS4wMi0uNzE4LTYuNTQ5IDEuNTItNi43OTUgMy4zMzNWMjB6Ii8+PC9zdmc+'
        })
    }).addTo(disasterMap)
        .bindPopup('Safe Zone / Shelter').openPopup();
// ...existing code...

    // Simulated route line (Straight line path)
    const routeLine = L.polyline([userCoords, SAFE_ZONE_LOCATION], {color: 'red', weight: 5}).addTo(disasterMap);
    
    // Adjust the map view to show both points
    disasterMap.fitBounds(routeLine.getBounds());
}

// --- AI RESCUE ACTIVATION ---
function activateAIGuide() {
    // Prevent multiple activations
    if (activateGpsBtn.disabled) return;
    
    activateGpsBtn.disabled = true;
    activateGpsBtn.textContent = 'Guidance Active...';
    activateGpsBtn.style.backgroundColor = '#007ACC';
    guidanceOutput.innerHTML = '';
    
    // 1. Initiate location request
    requestUserLocation();

    // 2. Start guidance simulation after a delay (allowing time for location fetching)
    setTimeout(() => {
        let stepIndex = 0;

        const guidanceInterval = setInterval(() => {
            if (stepIndex < simulatedGuidance.length) {
                guidanceOutput.innerHTML += `<p class="instruction-step">${simulatedGuidance[stepIndex]}</p>`;
                // Scroll to show the latest instruction
                guidanceOutput.scrollTop = guidanceOutput.scrollHeight;
                stepIndex++;
            } else {
                clearInterval(guidanceInterval);
                activateGpsBtn.textContent = 'REACHED SAFE ZONE (Simulated)';
                activateGpsBtn.style.backgroundColor = '#4CAF50';
                
                // Re-enable button after a pause
                setTimeout(() => {
                    activateGpsBtn.disabled = false;
                    activateGpsBtn.textContent = 'RESTART SIMULATION';
                    activateGpsBtn.style.backgroundColor = '#FF5733';
                }, 5000); 
            }
        }, 2500);
    }, 2000); 
}


// --- DISASTER REPORTING LOGIC ---
function handleReportSubmission(event) {
    event.preventDefault(); 

    const type = document.getElementById('disaster-type').value;
    const description = document.getElementById('description').value;
    const location = document.getElementById('location-details').value;
    const images = document.getElementById('image-upload').files;
    
    // Simple validation
    if (!type || !description || !location) {
        reportMessage.textContent = "Error: Please fill in all required fields.";
        reportMessage.className = 'message-status error';
        return;
    }

    // Use the dynamically determined CURRENT_LOCATION for the report
    const simulatedGps = `${CURRENT_LOCATION[0]}, ${CURRENT_LOCATION[1]}`;
    
    const reportData = {
        type: type,
        description: description,
        locationDetails: location,
        gps: simulatedGps,
        imageCount: images.length,
        timestamp: new Date().toLocaleString()
    };

    console.log("Emergency Report Submitted:", reportData);

    // Simulate success message
    reportMessage.textContent = `Report received! Hazard Type: ${type}. Images uploaded: ${images.length}. GPS attached: ${simulatedGps}. Command center alerted.`;
    reportMessage.className = 'message-status success';
    
    // Clear the form and message
    reportForm.reset();
    setTimeout(() => {
        reportMessage.textContent = '';
        reportMessage.className = 'message-status';
    }, 8000);
}


// --- COUNTER LOGIC (Animated Statistics) ---
function startCounter(targetElement) {
    if (targetElement.classList.contains('counted')) {
        return;
    }
    targetElement.classList.add('counted'); 

    const finalValue = parseInt(targetElement.getAttribute('data-target'));
    const duration = 2000; 
    let startTime = null;

    function animate(timestamp) {
        if (!startTime) startTime = timestamp;
        const progress = timestamp - startTime;
        const currentProgress = Math.min(progress / duration, 1);
        // Easing function for smoother appearance
        const easedProgress = 1 - Math.pow(1 - currentProgress, 3); 
        let currentValue = Math.floor(easedProgress * finalValue);
        targetElement.textContent = currentValue.toLocaleString('en-IN');

        if (progress < duration) {
            window.requestAnimationFrame(animate);
        } else {
            targetElement.textContent = finalValue.toLocaleString('en-IN');
        }
    }
    window.requestAnimationFrame(animate);
}

// --- INTERSECTION OBSERVER SETUP for Scroll Animations ---
const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add(ANIMATE_CLASS);
            
            // Trigger the counter when the stat box comes into view
            if (entry.target.classList.contains('stat-box')) {
                const statNumber = entry.target.querySelector('.stat-number');
                if (statNumber) {
                    startCounter(statNumber);
                }
            }

            // Stop observing once element is visible
            observer.unobserve(entry.target);
        }
    });
}, {
    rootMargin: '0px 0px -100px 0px', // Start animation 100px before reaching the bottom of the viewport
    threshold: 0.1 
});

// --- Initialization on Document Load ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Observe all elements tagged for scroll animations
    document.querySelectorAll('.animate-on-scroll').forEach(element => {
        observer.observe(element);
    });

    // 2. Attach event listener for the AI rescue activation button
    activateGpsBtn.addEventListener('click', activateAIGuide);
    
    // 3. Attach event listener for the disaster reporting form submission
    reportForm.addEventListener('submit', handleReportSubmission);
});