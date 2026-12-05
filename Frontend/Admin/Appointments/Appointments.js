const appointmentsBody = document.getElementById("appointmentsBody");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const appointmentStatusLabels = {
  scheduled: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled"
};
const appointmentStatusColors = {
  scheduled: "amber",
  completed: "green",
  cancelled: "red"
};
let appointments = [];

function renderAppointments() {
  const term = searchInput.value.trim().toLowerCase();
  const wantedStatus = statusFilter.value === "upcoming" ? "scheduled" : statusFilter.value;
  const matchingAppointments = appointments.filter(appointment => {
    const text = `${appointment.pet_name} ${appointment.owner_name} ${appointment.vet_name} ${appointment.reason || ""}`.toLowerCase();
    return text.includes(term) && (wantedStatus === "all" || appointment.status === wantedStatus);
  });

  appointmentsBody.replaceChildren();
  if (!matchingAppointments.length) {
    const row = document.createElement("tr");
    const empty = createCell("No appointments found.", "", "empty");
    empty.colSpan = 6;
    row.appendChild(empty);
    appointmentsBody.appendChild(row);
    return;
  }

  matchingAppointments.forEach(appointment => {
    const row = document.createElement("tr");
    const petCell = document.createElement("td");
    petCell.dataset.label = "Pet";
    const petName = document.createElement("div");
    petName.className = "cell-main";
    petName.textContent = appointment.pet_name;
    const ownerName = document.createElement("div");
    ownerName.className = "cell-sub";
    ownerName.textContent = appointment.owner_name;
    petCell.append(petName, ownerName);

    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";
    const statusWrap = document.createElement("div");
    statusWrap.appendChild(createBadge(appointmentStatusLabels[appointment.status], appointmentStatusColors[appointment.status]));
    const select = document.createElement("select");
    select.className = "input status-select";
    select.dataset.id = appointment.id;
    [
      ["scheduled", "Upcoming"],
      ["completed", "Completed"],
      ["cancelled", "Cancelled"]
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = appointment.status === value;
      select.appendChild(option);
    });
    statusWrap.appendChild(select);
    statusCell.appendChild(statusWrap);

    const actionCell = document.createElement("td");
    actionCell.dataset.label = "Actions";
    const remove = document.createElement("button");
    remove.className = "btn btn-danger btn-small";
    remove.dataset.action = "delete";
    remove.dataset.id = appointment.id;
    remove.textContent = "Delete";
    actionCell.appendChild(remove);

    row.append(
      petCell,
      createCell(appointment.vet_name, "Vet"),
      createCell(`${formatDate(appointment.appointment_date)}, ${formatTime(appointment.appointment_time)}`, "Date & time"),
      createCell(appointment.reason, "Reason"),
      statusCell,
      actionCell
    );
    appointmentsBody.appendChild(row);
  });
}

async function loadAppointments() {
  try {
    const data = await adminApi("/admin/appointments");
    appointments = data.items;
    renderAppointments();
  } catch (error) {
    showAdminError(error, "Could not load appointments.");
  }
}

appointmentsBody.addEventListener("change", async event => {
  const select = event.target.closest("select[data-id]");
  if (!select) return;
  const appointment = appointments.find(item => String(item.id) === select.dataset.id);
  if (!appointment) return;

  try {
    await adminApi(`/admin/appointments/${encodeURIComponent(appointment.id)}`, {
      method: "PUT",
      body: { status: select.value }
    });
    await loadAppointments();
  } catch (error) {
    showAdminError(error, "Could not update this appointment.");
  }
});

appointmentsBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action='delete']");
  if (!button) return;
  const appointment = appointments.find(item => String(item.id) === button.dataset.id);
  if (!appointment || !confirmAction("Delete this appointment?")) return;

  try {
    await adminApi(`/admin/appointments/${encodeURIComponent(appointment.id)}`, { method: "DELETE" });
    await loadAppointments();
  } catch (error) {
    showAdminError(error, "Could not delete this appointment.");
  }
});

searchInput.addEventListener("input", renderAppointments);
statusFilter.addEventListener("change", renderAppointments);
loadAppointments();
