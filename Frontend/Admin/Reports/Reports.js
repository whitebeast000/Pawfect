function drawBars(elementId, rows, labelFor = row => row.label) {
  const container = document.getElementById(elementId);
  container.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "cell-sub";
    empty.textContent = "Nothing to show yet.";
    container.appendChild(empty);
    return;
  }

  const biggest = Math.max(...rows.map(row => Number(row.count)), 1);
  rows.forEach(row => {
    const barRow = document.createElement("div");
    barRow.className = "bar-row";
    const label = document.createElement("span");
    label.textContent = labelFor(row);
    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(Number(row.count) / biggest) * 100}%`;
    track.appendChild(fill);
    const count = document.createElement("span");
    count.className = "bar-count";
    count.textContent = String(row.count);
    barRow.append(label, track, count);
    container.appendChild(barRow);
  });
}

async function loadReports() {
  try {
    const data = await adminApi("/admin/reports");
    drawBars("speciesBars", data.pets_by_species);
    drawBars("appointmentBars", data.appointments_by_status, row => {
      const labels = { scheduled: "Upcoming", completed: "Completed", cancelled: "Cancelled" };
      return labels[row.label] || row.label;
    });
    drawBars("vaccineBars", data.vaccination_status);
    drawBars("articleBars", data.articles_by_category);
    drawBars("signupBars", data.signups_per_month, row => {
      const date = new Date(`${row.month}-01T00:00:00`);
      return Number.isNaN(date.getTime())
        ? row.month
        : date.toLocaleDateString("en", { month: "short", year: "2-digit" });
    });
  } catch (error) {
    showAdminError(error, "Could not load reports.");
  }
}

loadReports();
