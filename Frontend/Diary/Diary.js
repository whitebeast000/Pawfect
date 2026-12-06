// Diary.js - the pet diary cards, loaded from the backend

const container = document.getElementById("pet-diary-container");
const template = document.getElementById("pet-diary-template");

// "2026-10-04" -> "4 October 2026"
function formatDate(isoDate) {
    return new Date(isoDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function moodLabel(mood) {
    return mood ? mood.charAt(0).toUpperCase() + mood.slice(1) : "";
}

PawfectData.ready(["diary"]).then(function () {
    const entries = PawfectData.read("diary");

    if (entries.length === 0) {
        const empty = document.createElement("p");
        empty.style.cssText = "grid-column: 1 / -1; color: #8FA9A5;";
        empty.innerHTML = 'No diary entries yet. <a href="Add_Diary/Add_diary.html" style="text-decoration: none; color: #8f6b64; " >Write your first one</a>.';
        container.appendChild(empty);
        return;
    }

    entries.forEach(function (entry) {
        const card = template.content.cloneNode(true);

        card.querySelector(".pet-diary-image").src = entry.photo || "../Images/nav_bottom.jfif";
        card.querySelector(".pet-diary-category").textContent = moodLabel(entry.mood);
        card.querySelector(".pet-diary-title").textContent = entry.title;
        card.querySelector(".pet-diary-description").textContent = entry.text;
        card.querySelector(".pet-diary-image").alt = entry.title;
        card.querySelector(".pet-diary-date").textContent = formatDate(entry.date) + (entry.pet ? " · " + entry.pet : "");

        container.appendChild(card);
    });
}, function () {});
