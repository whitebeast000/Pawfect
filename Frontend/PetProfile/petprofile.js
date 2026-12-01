// petprofile.js - the pet profile page, loaded from the backend
PawfectProfiles.load().then(function (data) {

let pets = data.pets;

const params = new URLSearchParams(location.search);
const petNames = Object.keys(pets);

if (petNames.length === 0) {
    document.querySelector(".petprofile-page").innerHTML =
        '<div style="padding: 40px 0; color: #8f6b64;"><h2>No pets yet</h2>' +
        '<p><a href="../AddPet/addpet.html">Add your first pet</a> and its profile will appear here.</p></div>';
    return;
}

const requestedId = params.get("id");
const requestedName = params.get("pet") || "";

let selectedKey =
    petNames.find(key => requestedId && String(pets[key].id) === requestedId) ||
    petNames.find(key => key.toLowerCase() === requestedName.toLowerCase()) ||
    petNames[0];

let currentPet = pets[selectedKey];

const $ = id => document.getElementById(id);

const editButton = $("edit-profile-btn");
const modal = $("edit-modal");
const closeButton = $("close-edit-modal");
const cancelButton = $("cancel-edit");
const form = $("edit-pet-form");
const message = $("edit-message");

const nameInput = $("edit-name");
const breedInput = $("edit-breed");
const ageInput = $("edit-age");
const ageUnitInput = $("edit-age-unit");
const genderInput = $("edit-gender");
const colorInput = $("edit-color");

function formatAge(pet) {
    const age = Number(pet.age);
    if (!Number.isFinite(age)) return "";

    return `${age} ${pet.ageUnit || "years"}`;
}

function formatDate(dateString) {
    if (!dateString) return "";

    const date = new Date(`${dateString}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateString;

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getSortedWeights() {
    return [...currentPet.weights].sort((a, b) =>
        a.date.localeCompare(b.date)
    );
}

function renderActivity() {
    const list = $("activity-list");
    list.replaceChildren();

    const activities = [...currentPet.activity];

    currentPet.weights.forEach(record => {
        activities.push({
            icon: "⚖",
            title: `Weight recorded: ${record.weight} kg`,
            date: formatDate(record.date),
            sortDate: record.date
        });
    });

    currentPet.vaccineRecords.forEach(record => {
        activities.push({
            icon: "✚",
            title: `${record.vaccine} vaccination`,
            date: formatDate(record.given),
            sortDate: record.given
        });
    });

    activities.sort((a, b) =>
        (b.sortDate || "").localeCompare(a.sortDate || "")
    );

    activities.slice(0, 5).forEach(item => {
        const li = document.createElement("li");
        li.className = "petprofile-item";

        const icon = document.createElement("span");
        icon.className = "petprofile-icon";
        icon.textContent = item.icon || "•";

        const details = document.createElement("div");

        const title = document.createElement("p");
        title.className = "petprofile-item-title";
        title.textContent = item.title;

        const date = document.createElement("p");
        date.className = "petprofile-item-date";
        date.textContent = item.date || "";

        details.append(title, date);
        li.append(icon, details);
        list.appendChild(li);
    });

    if (!activities.length) {
        const li = document.createElement("li");
        li.className = "petprofile-item-title";
        li.textContent = "No recent activity yet.";
        list.appendChild(li);
    }
}

function renderWeightChart() {
    const records = getSortedWeights();
    const line = $("weight-line");
    const dots = $("weight-dots");
    const note = $("chart-note");

    line.setAttribute("points", "");
    dots.replaceChildren();

    if (!records.length) {
        note.textContent = "No weight records available yet.";
        return;
    }

    const values = records.map(record => Number(record.weight));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const left = 15, right = 475, top = 20, bottom = 155;

    const points = values.map((weight, index) => {
        const x = records.length === 1
            ? (left + right) / 2
            : left + index * (right - left) / (records.length - 1);

        const y = bottom - ((weight - min) / range) * (bottom - top);
        return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

    line.setAttribute("points", points.map(point => point.join(",")).join(" "));

    points.forEach(([cx, cy], index) => {
        const circle = document.createElementNS(
            "http://www.w3.org/2000/svg", "circle"
        );

        circle.setAttribute("cx", cx);
        circle.setAttribute("cy", cy);
        circle.setAttribute("r", "5");

        const title = document.createElementNS(
            "http://www.w3.org/2000/svg", "title"
        );

        title.textContent = `${records[index].date}: ${records[index].weight} kg`;
        circle.appendChild(title);
        dots.appendChild(circle);
    });

    const latest = records[records.length - 1];
    currentPet.weight = Number(latest.weight);
    $("stat-weight").textContent = `${latest.weight} kg`;
    note.textContent =
        `${records.length} recorded measurements · Latest: ${latest.weight} kg`;
}

function renderProfile() {
    $("profile-title").textContent = currentPet.name;
    $("profile-name").textContent = currentPet.name;
    $("profile-subtitle").textContent = currentPet.gender
        ? `${currentPet.breed} · ${currentPet.gender}`
        : currentPet.breed;

    $("profile-meta").textContent = [
        formatAge(currentPet),
        currentPet.weight !== undefined ? `${currentPet.weight} kg` : "",
        currentPet.color || ""
    ].filter(Boolean).join(" · ");

    $("profile-avatar").alt = currentPet.name;
    if (currentPet.photo) {
        $("profile-avatar").src = currentPet.photo;
    }
    document.title = `${currentPet.name}'s Profile - Pawfect`;
    $("profile-status").textContent = currentPet.status || "Healthy";
    $("stat-health").textContent = currentPet.health || "Good";

    const weights = getSortedWeights();
    if (weights.length) {
        currentPet.weight = Number(weights[weights.length - 1].weight);
    }

    $("stat-weight").textContent = `${currentPet.weight ?? "—"} kg`;
    $("stat-vaccinations").textContent = currentPet.vaccineRecords.length;
    $("stat-visits").textContent = currentPet.vetVisits ?? 0;

    renderActivity();
    renderWeightChart();
}

function openEditModal() {
    nameInput.value = currentPet.name || "";
    breedInput.value = currentPet.breed || "";
    ageInput.value = currentPet.age ?? 0;
    ageUnitInput.value = currentPet.ageUnit || "years";
    genderInput.value = currentPet.gender || "";
    colorInput.value = currentPet.color || "";
    message.textContent = "";

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    nameInput.focus();
}

function closeEditModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    editButton.focus();
}

editButton.addEventListener("click", openEditModal);
closeButton.addEventListener("click", closeEditModal);
cancelButton.addEventListener("click", closeEditModal);

modal.addEventListener("click", event => {
    if (event.target === modal) closeEditModal();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) closeEditModal();
});

form.addEventListener("submit", event => {
    event.preventDefault();

    const newName = nameInput.value.trim();
    const newBreed = breedInput.value.trim();
    const newAge = Number(ageInput.value);

    if (!newName || !newBreed || !Number.isFinite(newAge) || newAge < 0) {
        message.textContent = "Please enter a valid name, breed, and age.";
        return;
    }

    const existingKey = Object.keys(pets).find(
        key => key.toLowerCase() === newName.toLowerCase()
    );

    if (existingKey && existingKey !== selectedKey) {
        message.textContent = "A pet with this name already exists.";
        return;
    }

    const body = {
        name: newName,
        breed: newBreed,
        gender: genderInput.value,
        colour: colorInput.value.trim()
    };

    // the birth date only changes when the age was changed
    if (newAge !== currentPet.age || ageUnitInput.value !== currentPet.ageUnit) {
        body.date_of_birth = PawfectProfiles.ageToDob(newAge, ageUnitInput.value);
    }

    const saveButton = form.querySelector('button[type="submit"]');
    saveButton.disabled = true;

    PawfectProfiles.updatePet(currentPet.id, body).then(row => {
        const parts = PawfectProfiles.ageParts(row.date_of_birth);

        currentPet.name = row.name;
        currentPet.breed = row.breed || row.species;
        currentPet.gender = row.gender || "";
        currentPet.color = row.colour || "";
        currentPet.dob = row.date_of_birth;
        if (parts.age !== undefined) {
            currentPet.age = parts.age;
            currentPet.ageUnit = parts.ageUnit;
        }

        if (row.name !== selectedKey) {
            delete pets[selectedKey];
            pets[row.name] = currentPet;
            selectedKey = row.name;
        }

        const url = new URL(location.href);
        url.searchParams.set("pet", selectedKey);
        history.replaceState({}, "", url);

        updateTabLinks();
        renderProfile();
        closeEditModal();
    }).catch(error => {
        message.textContent = error.message;
    }).finally(() => {
        saveButton.disabled = false;
    });
});

// the Weight and Vaccination tabs open for THIS pet
function updateTabLinks() {
    const query = `?pet=${encodeURIComponent(selectedKey)}&id=${currentPet.id}`;
    const weightLink = $("weightTrackingLink");
    const vaccinationLink = $("vaccinationLink");

    if (weightLink) weightLink.href = `../Health/WeightTracking/Weight.html${query}`;
    if (vaccinationLink) vaccinationLink.href = `../Health/Vaccination/Vaccination.html${query}`;
}

updateTabLinks();
renderProfile();

}, function () {});
