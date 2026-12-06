const statsRow = document.getElementById("statsRow");
const activityList = document.getElementById("activityList");
const latestUsersBody = document.getElementById("latestUsersBody");
const activityIcons = {
  user: "bi-person",
  pet: "bi-heart",
  appointment: "bi-calendar-check",
  article: "bi-journal-text",
  vaccination: "bi-shield-plus"
};

function renderStats(counts) {
  const stats = [
    { key: "users", icon: "bi-person", label: "Users" },
    { key: "pets", icon: "bi-heart", label: "Pets" },
    { key: "appointments", icon: "bi-calendar-check", label: "Appointments" },
    { key: "articles", icon: "bi-journal-text", label: "Articles" },
    { key: "vaccinations", icon: "bi-shield-plus", label: "Vaccinations" }
  ];

  statsRow.replaceChildren();
  stats.forEach(stat => {
    const card = document.createElement("div");
    card.className = "card stat";
    const icon = document.createElement("div");
    icon.className = "stat-icon";
    const iconElement = document.createElement("i");
    iconElement.className = `bi ${stat.icon}`;
    icon.appendChild(iconElement);
    const details = document.createElement("div");
    const number = document.createElement("div");
    number.className = "stat-number";
    number.textContent = String(counts[stat.key] || 0);
    const label = document.createElement("div");
    label.className = "stat-label";
    label.textContent = stat.label;
    details.append(number, label);
    card.append(icon, details);
    statsRow.appendChild(card);
  });
}

function renderActivity(activity) {
  activityList.replaceChildren();
  if (!activity.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No recent activity.";
    activityList.appendChild(empty);
    return;
  }

  activity.forEach(item => {
    const row = document.createElement("div");
    row.className = "list-item";
    const icon = document.createElement("div");
    icon.className = "list-icon";
    const iconElement = document.createElement("i");
    iconElement.className = `bi ${activityIcons[item.kind] || "bi-clock"}`;
    icon.appendChild(iconElement);
    const details = document.createElement("div");
    const title = document.createElement("div");
    title.className = "cell-main";
    title.textContent = item.title;
    const time = document.createElement("div");
    time.className = "cell-sub";
    time.textContent = formatDate(item.at);
    details.append(title, time);
    row.append(icon, details);
    activityList.appendChild(row);
  });
}

function renderLatestUsers(users) {
  latestUsersBody.replaceChildren();
  users.forEach(user => {
    const row = document.createElement("tr");
    const nameCell = createCell(user.full_name, "Name", "cell-main");
    const petsCell = createCell(user.role === "admin" ? "—" : user.pet_count, "Pets");
    const roleCell = document.createElement("td");
    roleCell.dataset.label = "Role";
    roleCell.appendChild(createBadge(user.role === "admin" ? "Admin" : "Owner", "green"));
    row.append(nameCell, petsCell, roleCell);
    latestUsersBody.appendChild(row);
  });
}

async function loadDashboard() {
  try {
    const data = await adminApi("/admin/stats");
    renderStats(data.counts);
    renderActivity(data.activity);
    renderLatestUsers(data.latest_users);
  } catch (error) {
    showAdminError(error, "Could not load the dashboard.");
  }
}

loadDashboard();
