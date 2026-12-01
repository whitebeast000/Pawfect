// Vaccination.js - vaccination records, loaded from and saved to the backend
PawfectProfiles.load().then(function (data) {

let pets = data.pets;
const petNames = Object.keys(pets);

// the pet tabs and the pet dropdown are built from MY pets (they were fixed names in the page)
const tabContainer = document.querySelector(".pet-tabs");
const tabTemplate = tabContainer.querySelector(".pet-tab").cloneNode(true);
tabContainer.replaceChildren();
petNames.forEach(name => {
    const tab = tabTemplate.cloneNode(true);
    tab.dataset.pet = name;
    tab.textContent = name;
    tab.classList.remove("active");
    tab.setAttribute("aria-selected", "false");
    tabContainer.appendChild(tab);
});
const petDropdown = document.getElementById("petName");
petDropdown.replaceChildren();
petNames.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    petDropdown.appendChild(option);
});

const tableBody = document.getElementById("vaccineTableBody");
const petTabs = document.querySelectorAll(".pet-tab");
const formPanel = document.getElementById("vaccineFormPanel");
const modalBackdrop = document.getElementById("vaccineModalBackdrop");
const openFormButton = document.getElementById("openVaccineForm");
const closeFormButton = document.getElementById("closeVaccineForm");
const cancelFormButton = document.getElementById("cancelVaccineForm");
const vaccineForm = document.getElementById("vaccineForm");
const petNameInput = document.getElementById("petName");
const vaccineNameInput = document.getElementById("vaccineName");
const givenDateInput = document.getElementById("givenDate");
const dueDateInput = document.getElementById("dueDate");

if (petNames.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.innerHTML = 'You have no pets yet. <a href="../../AddPet/addpet.html">Add a pet</a> first.';
    row.appendChild(cell);
    tableBody.appendChild(row);
    openFormButton.disabled = true;
    return;
}

const params = new URLSearchParams(location.search);
const requestedId = params.get("id");
const requestedPet = params.get("pet") || "";

let selectedPet =
    petNames.find(name => requestedId && String(pets[name].id) === requestedId) ||
    petNames.find(name => name.toLowerCase() === requestedPet.toLowerCase()) ||
    petNames[0];

function formatDate(value) {
    if (!value) return "—";
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year.slice(-2)}`;
}

function getVaccineStatus(dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(`${dueDate}T00:00:00`);
    const daysRemaining = Math.ceil(
        (due - today) / (1000 * 60 * 60 * 24)
    );

    if (daysRemaining < 0) {
        return { label: "Overdue", className: "overdue" };
    }

    if (daysRemaining <= 30) {
        return { label: "Due soon", className: "due-soon" };
    }

    return { label: "Up to date", className: "up-to-date" };
}

function renderVaccinations() {
    tableBody.replaceChildren();

    const records = pets[selectedPet].vaccineRecords || [];

    if (!records.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.textContent = "No vaccination records yet.";
        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    records.forEach(record => {
        const row = document.createElement("tr");
        const vaccineCell = document.createElement("td");
        const givenCell = document.createElement("td");
        const dueCell = document.createElement("td");
        const statusCell = document.createElement("td");

        const badge = document.createElement("span");
        const status = getVaccineStatus(record.due);

        vaccineCell.textContent = record.vaccine;
        givenCell.textContent = formatDate(record.given);
        dueCell.textContent = formatDate(record.due);

        badge.className = `vaccine-status ${status.className}`;
        badge.textContent = status.label;

        statusCell.appendChild(badge);
        row.append(vaccineCell, givenCell, dueCell, statusCell);
        tableBody.appendChild(row);
    });
}

function selectPet(name) {
    if (!pets[name]) return;

    selectedPet = name;
    petNameInput.value = name;

    petTabs.forEach(tab => {
        const active = tab.dataset.pet === name;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
    });

    const url = new URL(location.href);
    url.searchParams.set("pet", name);
    history.replaceState({}, "", url);

    renderVaccinations();
}

petTabs.forEach(tab => {
    tab.addEventListener("click", () => selectPet(tab.dataset.pet));
});

function openVaccineModal() {
    formPanel.hidden = false;
    modalBackdrop.hidden = false;
    petNameInput.value = selectedPet;
    vaccineNameInput.focus();
}

function closeVaccineModal() {
    formPanel.hidden = true;
    modalBackdrop.hidden = true;
    vaccineForm.reset();
    petNameInput.value = selectedPet;
}

openFormButton.addEventListener("click", openVaccineModal);
closeFormButton.addEventListener("click", closeVaccineModal);
cancelFormButton.addEventListener("click", closeVaccineModal);
modalBackdrop.addEventListener("click", closeVaccineModal);

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !formPanel.hidden) {
        closeVaccineModal();
    }
});

vaccineForm.addEventListener("submit", event => {
    event.preventDefault();

    const pet = petNameInput.value;
    const vaccine = vaccineNameInput.value.trim();
    const given = givenDateInput.value;
    const due = dueDateInput.value;

    if (!pets[pet]) {
        alert("Please select a valid pet.");
        return;
    }

    if (!vaccine || !given || !due) {
        alert("Please complete all fields.");
        return;
    }

    if (due < given) {
        alert("The next due date cannot be earlier than the given date.");
        return;
    }

    const saveButton = vaccineForm.querySelector('button[type="submit"]');
    if (saveButton) saveButton.disabled = true;

    PawfectProfiles.addVaccine(pets[pet].id, vaccine, given, due).then(record => {
        pets[pet].vaccineRecords.push(record);
        pets[pet].vaccinations = pets[pet].vaccineRecords.length;

        selectPet(pet);
        closeVaccineModal();
    }).catch(error => {
        alert(error.message);
    }).finally(() => {
        if (saveButton) saveButton.disabled = false;
    });
});

selectPet(selectedPet);
renderVaccinations();

}, function () {});
