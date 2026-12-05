const vaccinationsBody = document.getElementById("vaccinationsBody");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
let vaccinations = [];

function renderVaccinations() {
  const term = searchInput.value.trim().toLowerCase();
  const wantedStatus = statusFilter.value;
  const matchingRecords = vaccinations.filter(record => {
    const text = `${record.pet_name} ${record.owner_name} ${record.vaccine_name}`.toLowerCase();
    return text.includes(term) && (wantedStatus === "all" || getVaccineStatus(record.next_due).label === wantedStatus);
  });

  vaccinationsBody.replaceChildren();
  if (!matchingRecords.length) {
    const row = document.createElement("tr");
    const empty = createCell("No vaccination records found.", "", "empty");
    empty.colSpan = 6;
    row.appendChild(empty);
    vaccinationsBody.appendChild(row);
    return;
  }

  matchingRecords.forEach(record => {
    const row = document.createElement("tr");
    const petCell = document.createElement("td");
    petCell.dataset.label = "Pet";
    const pet = document.createElement("div");
    pet.className = "cell-main";
    pet.textContent = record.pet_name;
    const owner = document.createElement("div");
    owner.className = "cell-sub";
    owner.textContent = record.owner_name;
    petCell.append(pet, owner);

    const status = getVaccineStatus(record.next_due);
    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";
    statusCell.appendChild(createBadge(status.label, status.color));

    const actions = document.createElement("td");
    actions.dataset.label = "Actions";
    const remove = document.createElement("button");
    remove.className = "btn btn-danger btn-small";
    remove.dataset.id = record.id;
    remove.textContent = "Delete";
    actions.appendChild(remove);

    row.append(
      petCell,
      createCell(record.vaccine_name, "Vaccine"),
      createCell(formatDate(record.given_on), "Given"),
      createCell(formatDate(record.next_due), "Next due"),
      statusCell,
      actions
    );
    vaccinationsBody.appendChild(row);
  });
}

async function loadVaccinations() {
  try {
    const data = await adminApi("/admin/vaccinations");
    vaccinations = data.items;
    renderVaccinations();
  } catch (error) {
    showAdminError(error, "Could not load vaccination records.");
  }
}

vaccinationsBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  const record = vaccinations.find(item => String(item.id) === button.dataset.id);
  if (!record || !confirmAction("Delete this vaccination record?")) return;

  try {
    await adminApi(`/admin/vaccinations/${encodeURIComponent(record.id)}`, { method: "DELETE" });
    await loadVaccinations();
  } catch (error) {
    showAdminError(error, "Could not delete this vaccination record.");
  }
});

searchInput.addEventListener("input", renderVaccinations);
statusFilter.addEventListener("change", renderVaccinations);
loadVaccinations();
