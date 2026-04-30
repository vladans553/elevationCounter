const input = document.getElementById("locationInput");
const submitBtn = document.getElementById("submitBtn");
const clearBtn = document.getElementById("clearBtn");

const metersEl = document.getElementById("meters");
const feetEl = document.getElementById("feet");
const resultsList = document.getElementById("resultsList");

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const ELEVATION_URL = "https://api.open-meteo.com/v1/elevation";

// EVENT LISTENERS
submitBtn.addEventListener("click", searchLocation);
clearBtn.addEventListener("click", clearAll);

input.addEventListener("input", () => {
    resetResults();
    metersEl.textContent = "-- m";
    feetEl.textContent = "-- ft";
});

input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        searchLocation();
    }
});

// Pomoćna funkcija za prikaz grešaka crvenom bojom
function showError(message) {
    resultsList.innerHTML = `<p style="color: #ff4d4d; font-weight: bold; margin-top: 10px;">${message}</p>`;
}

async function searchLocation() {
    const query = input.value.trim();

    // --- VALIDACIJA UNOSA ---
    
    if (!query) {
        showError("Please enter a location name.");
        return;
    }

    if (query.length < 3) {
        showError("Location name must be at least 3 characters long.");
        return;
    }

    if (/^\d+$/.test(query)) {
        showError("Location name cannot consist of numbers only.");
        return;
    }

    const specialCharRegex = /^[a-zA-Z\s\-čćžšđČĆŽŠĐ]+$/;
    if (!specialCharRegex.test(query)) {
        showError("Please use only letters. Special characters are not allowed.");
        return;
    }

    // --- KRAJ VALIDACIJE ---

    resetResults();
    resultsList.innerHTML = `<p>Searching for locations...</p>`;

    try {
        const geoRes = await fetch(
            `${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=6`
        );

        const geoData = await geoRes.json();

        if (!geoData.length) {
            showError("No results found. Try a different name.");
            return;
        }

        resetResults(); 

        geoData.forEach((place) => {
            const item = document.createElement("div");
            item.className = "result-item";

            item.innerHTML = `
                <strong>${place.display_name.split(",")[0]}</strong><br>
                <small>${place.display_name}</small>
            `;

            item.addEventListener("click", () => {
                getElevation(place.lat, place.lon, place.display_name);
            });

            resultsList.appendChild(item);
        });

    } catch (err) {
        console.error("Geocoding error:", err);
        showError("Service temporarily unavailable. Please try again later.");
    }
}

async function getElevation(lat, lon, name) {
    try {
        resultsList.innerHTML = `<p>Loading elevation...</p>`;

        const res = await fetch(`${ELEVATION_URL}?latitude=${lat}&longitude=${lon}`);
        const data = await res.json();

        if (data.elevation === undefined || data.elevation.length === 0) {
            throw new Error("No elevation data");
        }

        const meters = data.elevation[0];
        const feet = meters * 3.28084;

        metersEl.textContent = meters.toFixed(2) + " m";
        feetEl.textContent = feet.toFixed(2) + " ft";

        resultsList.innerHTML = `<p><strong>${name}</strong></p>`;

    } catch (err) {
        console.error("Elevation error:", err);
        showError("Failed to get elevation data.");
    }
}

function clearAll() {
    input.value = "";
    resetResults();
    metersEl.textContent = "-- m";
    feetEl.textContent = "-- ft";
}

function resetResults() {
    resultsList.innerHTML = "";
}