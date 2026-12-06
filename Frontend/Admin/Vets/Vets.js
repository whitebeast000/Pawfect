const vetForm = document.getElementById("vetForm");
const vetNameInput = document.getElementById("vetName");
const vetPhoneInput = document.getElementById("vetPhone");
const vetsBody = document.getElementById("vetsBody");
let vets = [];

function renderVets() {
  vetsBody.replaceChildren();
  if (!vets.length) {
    const row = document.createElement("tr");
    const empty = createCell("No vets have been added yet.", "", "empty");
    empty.colSpan = 4;
    row.appendChild(empty);
    vetsBody.appendChild(row);
    return;
  }

  vets.forEach(vet => {
    const row = document.createElement("tr");
    const nameCell = createCell(vet.full_name, "Vet", "cell-main");
    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";
    statusCell.appendChild(createBadge(vet.is_active ? "Active" : "Inactive", vet.is_active ? "green" : "grey"));

    const actions = document.createElement("td");
    actions.dataset.label = "Actions";
    const buttons = document.createElement("div");
    buttons.className = "row-actions";
    const toggle = document.createElement("button");
    toggle.className = "btn btn-outline btn-small";
    toggle.dataset.action = "toggle";
    toggle.dataset.id = vet.id;
    toggle.textContent = vet.is_active ? "Deactivate" : "Activate";
    const remove = document.createElement("button");
    remove.className = "btn btn-danger btn-small";
    remove.dataset.action = "delete";
    remove.dataset.id = vet.id;
    remove.textContent = "Delete";
    buttons.append(toggle, remove);
    actions.appendChild(buttons);

    row.append(nameCell, createCell(vet.phone, "Phone"), statusCell, actions);
    vetsBody.appendChild(row);
  });
}

async function loadVets() {
  try {
    const data = await adminApi("/admin/vets");
    vets = data.items;
    renderVets();
  } catch (error) {
    showAdminError(error, "Could not load vets.");
  }
}

vetForm.addEventListener("submit", async event => {
  event.preventDefault();
  const fullName = vetNameInput.value.trim();
  const phone = vetPhoneInput.value.trim();
  if (fullName.length < 2 || fullName.length > 120) {
    window.alert("Enter a vet name between 2 and 120 characters.");
    return;
  }
  try {
    await adminApi("/admin/vets", {
      method: "POST",
      body: { full_name: fullName, phone }
    });
    vetForm.reset();
    await loadVets();
  } catch (error) {
    showAdminError(error, "Could not add this vet.");
  }
});

vetsBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const vet = vets.find(item => String(item.id) === button.dataset.id);
  if (!vet) return;

  if (button.dataset.action === "delete") {
    if (!confirmAction(`Delete ${vet.full_name}? Existing appointments will keep their date but no vet assignment.`)) return;
  }

  try {
    if (button.dataset.action === "toggle") {
      await adminApi(`/admin/vets/${encodeURIComponent(vet.id)}`, {
        method: "PUT",
        body: { is_active: !vet.is_active }
      });
    } else {
      await adminApi(`/admin/vets/${encodeURIComponent(vet.id)}`, { method: "DELETE" });
    }
    await loadVets();
  } catch (error) {
    showAdminError(error, "Could not update this vet.");
  }
});

loadVets();
