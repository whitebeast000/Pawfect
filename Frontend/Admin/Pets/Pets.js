const petsBody = document.getElementById("petsBody");
const searchInput = document.getElementById("searchInput");
const speciesFilter = document.getElementById("speciesFilter");
let pets = [];

function renderPets() {
  const term = searchInput.value.trim().toLowerCase();
  const species = speciesFilter.value;
  const matchingPets = pets.filter(pet => {
    const text = `${pet.name} ${pet.breed || ""} ${pet.owner_name} ${pet.owner_email}`.toLowerCase();
    return text.includes(term) && (species === "all" || pet.species === species);
  });

  petsBody.replaceChildren();
  if (!matchingPets.length) {
    const row = document.createElement("tr");
    const empty = createCell("No pets found.", "", "empty");
    empty.colSpan = 7;
    row.appendChild(empty);
    petsBody.appendChild(row);
    return;
  }

  matchingPets.forEach(pet => {
    const row = document.createElement("tr");
    const petCell = document.createElement("td");
    petCell.dataset.label = "Pet";
    const name = document.createElement("div");
    name.className = "cell-main";
    name.textContent = pet.name;
    const details = document.createElement("div");
    details.className = "cell-sub";
    details.textContent = pet.breed || pet.gender || "—";
    petCell.append(name, details);

    const ownerCell = document.createElement("td");
    ownerCell.dataset.label = "Owner";
    const owner = document.createElement("div");
    owner.className = "cell-main";
    owner.textContent = pet.owner_name;
    const email = document.createElement("div");
    email.className = "cell-sub";
    email.textContent = pet.owner_email;
    ownerCell.append(owner, email);

    const health = pet.health_status || "Healthy";
    const healthCell = document.createElement("td");
    healthCell.dataset.label = "Health";
    healthCell.appendChild(createBadge(health, health === "Healthy" ? "green" : "amber"));

    const actionCell = document.createElement("td");
    actionCell.dataset.label = "Actions";
    const remove = document.createElement("button");
    remove.className = "btn btn-danger btn-small";
    remove.dataset.id = pet.id;
    remove.textContent = "Remove";
    actionCell.appendChild(remove);

    row.append(
      petCell,
      createCell(pet.species, "Species"),
      ownerCell,
      createCell(getAge(pet.date_of_birth), "Age"),
      createCell(pet.weight_kg === null ? "—" : `${pet.weight_kg} kg`, "Weight"),
      healthCell,
      actionCell
    );
    petsBody.appendChild(row);
  });
}

async function loadPets() {
  try {
    const data = await adminApi("/admin/pets");
    pets = data.items;
    renderPets();
  } catch (error) {
    showAdminError(error, "Could not load pets.");
  }
}

petsBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  const pet = pets.find(item => String(item.id) === button.dataset.id);
  if (!pet || !confirmAction(`Remove ${pet.name}? This also removes their records.`)) return;

  try {
    await adminApi(`/admin/pets/${encodeURIComponent(pet.id)}`, { method: "DELETE" });
    await loadPets();
  } catch (error) {
    showAdminError(error, "Could not remove this pet.");
  }
});

searchInput.addEventListener("input", renderPets);
speciesFilter.addEventListener("change", renderPets);
loadPets();
