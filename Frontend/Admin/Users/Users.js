const usersBody = document.getElementById("usersBody");
const searchInput = document.getElementById("searchInput");
const roleFilter = document.getElementById("roleFilter");
let users = [];

function renderUsers() {
  const term = searchInput.value.trim().toLowerCase();
  const role = roleFilter.value;
  const matchingUsers = users.filter(user => {
    const matchesText = `${user.full_name} ${user.email}`.toLowerCase().includes(term);
    return matchesText && (role === "all" || user.role === role);
  });

  usersBody.replaceChildren();
  if (!matchingUsers.length) {
    const row = document.createElement("tr");
    const empty = createCell("No users found.", "", "empty");
    empty.colSpan = 6;
    row.appendChild(empty);
    usersBody.appendChild(row);
    return;
  }

  matchingUsers.forEach(user => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    nameCell.dataset.label = "Name";
    const name = document.createElement("div");
    name.className = "cell-main";
    name.textContent = user.full_name;
    const email = document.createElement("div");
    email.className = "cell-sub";
    email.textContent = user.email;
    nameCell.append(name, email);

    const roleCell = createCell(user.role === "admin" ? "Admin" : "Owner", "Role");
    const petsCell = createCell(user.role === "admin" ? "—" : user.pet_count, "Pets");
    const joinedCell = createCell(formatDate(user.joined_at), "Joined");
    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";
    statusCell.appendChild(createBadge(
      user.status === "active" ? "Active" : "Blocked",
      user.status === "active" ? "green" : "red"
    ));

    const actionsCell = document.createElement("td");
    actionsCell.dataset.label = "Actions";
    const actions = document.createElement("div");
    actions.className = "row-actions";
    if (user.role !== "admin" && user.id !== PawfectApi.getUser().id) {
      const toggle = document.createElement("button");
      toggle.className = "btn btn-outline btn-small";
      toggle.dataset.action = "toggle";
      toggle.dataset.id = user.id;
      toggle.textContent = user.status === "active" ? "Block" : "Unblock";
      const remove = document.createElement("button");
      remove.className = "btn btn-danger btn-small";
      remove.dataset.action = "delete";
      remove.dataset.id = user.id;
      remove.textContent = "Delete";
      actions.append(toggle, remove);
    }
    actionsCell.appendChild(actions);
    row.append(nameCell, roleCell, petsCell, joinedCell, statusCell, actionsCell);
    usersBody.appendChild(row);
  });
}

async function loadUsers() {
  try {
    const data = await adminApi("/admin/users");
    users = data.items;
    renderUsers();
  } catch (error) {
    showAdminError(error, "Could not load users.");
  }
}

usersBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const user = users.find(item => item.id === button.dataset.id);
  if (!user) return;

  if (button.dataset.action === "toggle") {
    const status = user.status === "active" ? "blocked" : "active";
    if (status === "blocked" && !confirmAction(`Block ${user.full_name}? They will be signed out immediately.`)) return;
    try {
      await adminApi(`/admin/users/${encodeURIComponent(user.id)}`, {
        method: "PUT",
        body: { status }
      });
      await loadUsers();
    } catch (error) {
      showAdminError(error, "Could not update this user.");
    }
  }

  if (button.dataset.action === "delete") {
    if (!confirmAction(`Delete ${user.full_name}? Their pets and records will be removed too.`)) return;
    try {
      await adminApi(`/admin/users/${encodeURIComponent(user.id)}`, { method: "DELETE" });
      await loadUsers();
    } catch (error) {
      showAdminError(error, "Could not delete this user.");
    }
  }
});

searchInput.addEventListener("input", renderUsers);
roleFilter.addEventListener("change", renderUsers);
loadUsers();
