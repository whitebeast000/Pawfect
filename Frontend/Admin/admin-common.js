const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: "bi-house", href: "../Dashboard/Dashboard.html" },
  { key: "users", label: "Users", icon: "bi-person", href: "../Users/Users.html" },
  { key: "pets", label: "Pets", icon: "bi-heart", href: "../Pets/Pets.html" },
  { key: "appointments", label: "Appointments", icon: "bi-calendar-check", href: "../Appointments/Appointments.html" },
  { key: "vaccinations", label: "Vaccinations", icon: "bi-shield-plus", href: "../Vaccinations/Vaccinations.html" },
  { key: "articles", label: "Articles", icon: "bi-journal-text", href: "../Articles/Articles.html" },
  { key: "vets", label: "Vets", icon: "bi-clipboard2-pulse", href: "../Vets/Vets.html" },
  { key: "reports", label: "Reports", icon: "bi-bar-chart", href: "../Reports/Reports.html" }
];

const LOGIN_PAGE = "../../Login_Signup/login.html";
const loginUrl = new URL("../Login_Signup/login.html", document.currentScript.src);
const dashboardUrl = new URL("../Dashboard/Dashboard.html", document.currentScript.src);

function guardAdmin() {
  if (!window.PawfectApi || !PawfectApi.isLoggedIn()) {
    window.location.replace(loginUrl.href);
    return false;
  }
  if (PawfectApi.getUser()?.role !== "admin") {
    window.location.replace(dashboardUrl.href);
    return false;
  }
  return true;
}

const isAdminPage = guardAdmin();

async function adminApi(path, options = {}) {
  try {
    return await PawfectApi.request(path, { ...options, auth: true });
  } catch (error) {
    if (error.status === 403 && PawfectApi.getUser()?.role !== "admin") {
      window.location.replace(dashboardUrl.href);
    }
    throw error;
  }
}

function showAdminError(error, fallback) {
  if (error && error.status === 0) {
    window.alert("Could not reach the server. Check your connection and try again.");
  } else if (error && error.status >= 500) {
    window.alert("The server could not complete that request. Please try again.");
  } else if (error && error.status >= 400 && error.status < 500 && error.message) {
    window.alert(error.message);
  } else {
    window.alert(fallback);
  }
}

function buildSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  const currentPage = document.body.dataset.page;
  const links = NAV_ITEMS.map(item => {
    const activeClass = item.key === currentPage ? "active" : "";
    return `<a href="${item.href}" class="${activeClass}"><i class="bi ${item.icon}"></i>${item.label}</a>`;
  }).join("");

  sidebar.innerHTML = `
    <div class="brand">
      <img src="../Pawfect_Logo.png" alt="Pawfect">
    </div>
    <nav class="nav">${links}</nav>
    <a href="../../index.html" class="logout">Back to Pawfect</a>
    <a href="${LOGIN_PAGE}" class="logout" id="adminLogout"><i class="bi bi-box-arrow-left"></i>Log out</a>
  `;

  document.getElementById("adminLogout").addEventListener("click", event => {
    event.preventDefault();
    PawfectApi.clearSession();
    window.location.replace(loginUrl.href);
  });
}

function formatDate(isoDate) {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatTime(time24) {
  if (!time24) return "—";
  const [hours, minutes] = time24.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function getAge(dob) {
  if (!dob) return "—";
  const months = Math.max(0, Math.floor((Date.now() - new Date(`${dob}T00:00:00`)) / (1000 * 60 * 60 * 24 * 30.44)));
  if (months < 12) return `${months} mo`;
  const years = Math.floor(months / 12);
  return years === 1 ? "1 yr" : `${years} yrs`;
}

function getVaccineStatus(nextDue) {
  if (!nextDue) return { label: "Up to date", color: "green" };
  const daysLeft = Math.ceil((new Date(`${nextDue}T00:00:00`) - new Date(new Date().toDateString())) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "Overdue", color: "red" };
  if (daysLeft <= 30) return { label: "Due soon", color: "amber" };
  return { label: "Up to date", color: "green" };
}

function createCell(value, label, className = "") {
  const cell = document.createElement("td");
  if (label) cell.dataset.label = label;
  if (className) cell.className = className;
  cell.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
  return cell;
}

function createBadge(label, color) {
  const badge = document.createElement("span");
  badge.className = `badge badge-${color}`;
  badge.textContent = label;
  return badge;
}

function confirmAction(message) {
  return window.confirm(message);
}

function setupMobileMenu() {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;

  const toggleBtn = document.createElement("button");
  toggleBtn.className = "menu-toggle";
  toggleBtn.setAttribute("aria-label", "Open menu");
  toggleBtn.innerHTML = '<i class="bi bi-list"></i>';

  const closeBtn = document.createElement("button");
  closeBtn.className = "menu-close";
  closeBtn.setAttribute("aria-label", "Close menu");
  closeBtn.innerHTML = '<i class="bi bi-x-lg"></i>';

  const overlay = document.createElement("div");
  overlay.className = "sidebar-overlay";
  sidebar.appendChild(closeBtn);
  document.body.append(toggleBtn, overlay);

  function setMenu(isOpen) {
    sidebar.classList.toggle("open", isOpen);
    overlay.classList.toggle("show", isOpen);
    document.body.classList.toggle("no-scroll", isOpen);
  }

  toggleBtn.addEventListener("click", () => setMenu(true));
  closeBtn.addEventListener("click", () => setMenu(false));
  overlay.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setMenu(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1024) setMenu(false);
  });
}

if (isAdminPage) {
  buildSidebar();
  setupMobileMenu();
}
