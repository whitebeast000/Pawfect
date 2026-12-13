
// Add_diary.js - the "new diary entry" form, saved on the backend
(function () {
    "use strict";

    var form = document.querySelector("form.add-diary-card");
    if (!form) {
        return;
    }

    function $(id) { return document.getElementById(id); }

    var photoInput = $("add-diary-photo");
    var preview = form.querySelector(".add-diary-photo-frame img");
    var petSelect = $("add-diary-species");
    var saveButton = form.querySelector('button[type="submit"]');
    var cancelLink = form.querySelector(".add-diary-btn-ghost");
    var photoData;

    if (cancelLink) {
        cancelLink.href = "../Diary.html";
    }

    // a small line for messages, just above the buttons
    var message = document.createElement("p");
    message.style.cssText = "margin: 0 0 12px; font-size: 14px; color: #b5524a; min-height: 18px;";
    form.querySelector(".add-diary-actions").insertAdjacentElement("beforebegin", message);

    photoInput.addEventListener("change", function () {
        var file = photoInput.files[0];
        if (!file) {
            return;
        }
        PawfectData.imageToDataUrl(file, 600).then(function (dataUrl) {
            photoData = dataUrl;
            preview.src = dataUrl;
            message.textContent = "";
        }, function (error) {
            message.textContent = error.message;
        });
    });

    PawfectData.ready(["diary"]).then(function () {
        var pets = PawfectData.read("pets");

        // the page came with sample values: start clean, today's date, the person's real pets
        $("diary-title").value = "";
        $("add-diary-desc").value = "";
        $("add-diary-dob").value = new Date().toISOString().slice(0, 10);
        petSelect.innerHTML = "";
        pets.forEach(function (pet) {
            var option = document.createElement("option");
            option.value = pet.name;
            option.textContent = pet.name;
            petSelect.appendChild(option);
        });
        if (pets.length === 0) {
            message.textContent = "Add a pet first, then you can write about them.";
            saveButton.disabled = true;
        }

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            message.textContent = "";

            var title = $("diary-title").value.trim();
            if (!title) { message.textContent = "Please give the entry a title."; return; }
            if (title.length > 100) { message.textContent = "The title is too long (max 100 characters)."; return; }
            if (!petSelect.value) { message.textContent = "Please choose a pet."; return; }
            if (!$("add-diary-dob").value) { message.textContent = "Please choose a date."; return; }

            var entry = {
                id: "new" + Date.now(),
                pet: petSelect.value,
                title: title,
                mood: $("add-diary-mood").value,
                date: $("add-diary-dob").value,
                text: $("add-diary-desc").value.trim()
            };
            if (photoData) {
                entry.photo = photoData;
            }

            var list = PawfectData.read("diary");
            list.push(entry);
            PawfectData.write("diary", list);
            saveButton.disabled = true;
            PawfectData.go("../Diary.html?msg=added").then(function () { saveButton.disabled = false; });
        });
    }, function () {});
})();
