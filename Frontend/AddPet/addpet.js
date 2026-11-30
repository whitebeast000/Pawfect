// addpet.js - the ONE page for adding and editing a pet, saved on the backend
//   addpet.html                      -> add a pet (back to My Pets afterwards)
//   addpet.html?from=dashboard       -> add a pet (back to the dashboard afterwards)
//   addpet.html?id=5&from=profile    -> edit pet 5 (back to its profile afterwards)
(function () {
    "use strict";

    var form = document.querySelector("form.addpet-card");
    if (!form) {
        return;
    }

    function $(id) { return document.getElementById(id); }

    var params = new URLSearchParams(window.location.search);
    var editId = params.get("id");
    var from = params.get("from");

    var photoInput = $("addpet-photo");
    var preview = form.querySelector(".addpet-photo-frame img");
    var saveButton = form.querySelector('button[type="submit"]');
    var cancelLink = form.querySelector(".addpet-btn-ghost");
    var actions = form.querySelector(".addpet-actions");
    var photoData;   // undefined = no new photo chosen
    var editing = null;

    function backUrl(petName, petId) {
        if (from === "dashboard") { return "../Dashboard/Dashboard.html"; }
        if (from === "profile" && petId) {
            return "../PetProfile/petprofile.html?pet=" + encodeURIComponent(petName) + "&id=" + petId;
        }
        return "../MyPet/MyPet.html";
    }
    cancelLink.href = backUrl(params.get("pet") || "", editId);

    // The page was designed with sample values filled in. Start with an empty form.
    ["addpet-name", "addpet-breed", "addpet-dob", "addpet-weight", "addpet-colour", "addpet-microchip", "addpet-desc"]
        .forEach(function (id) { $(id).value = ""; });

    // a small line for messages, just above the buttons
    var message = document.createElement("p");
    message.style.cssText = "margin: 0 0 12px; font-size: 14px; color: #b5524a; min-height: 18px;";
    actions.insertAdjacentElement("beforebegin", message);

    photoInput.addEventListener("change", function () {
        var file = photoInput.files[0];
        if (!file) {
            return;
        }
        PawfectData.imageToDataUrl(file, 400).then(function (dataUrl) {
            photoData = dataUrl;
            preview.src = dataUrl;
            message.textContent = "";
        }, function (error) {
            message.textContent = error.message;
        });
    });

    PawfectData.ready([]).then(function () {
        var pets = PawfectData.read("pets");

        if (editId) {
            editing = pets.filter(function (p) { return p.id === editId; })[0];
            if (!editing) {
                message.textContent = "This pet could not be found.";
                saveButton.disabled = true;
                return;
            }

            document.querySelector(".addpet-title").textContent = "Edit " + editing.name;
            document.querySelector(".addpet-subtitle").textContent = "Update the details or remove this pet.";
            saveButton.textContent = "Save changes";
            cancelLink.href = backUrl(editing.name, editing.id);

            $("addpet-name").value = editing.name;
            $("addpet-species").value = editing.species;
            $("addpet-breed").value = editing.breed || "";
            $("addpet-gender").value = editing.gender || $("addpet-gender").value;
            $("addpet-dob").value = editing.dob || "";
            $("addpet-weight").value = editing.weight === null || editing.weight === undefined ? "" : editing.weight;
            $("addpet-colour").value = editing.colour || "";
            $("addpet-microchip").value = editing.microchip || "";
            $("addpet-desc").value = editing.description || "";
            if (editing.photo) {
                preview.src = editing.photo;
            }

            var deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "addpet-btn addpet-btn-ghost";
            deleteButton.style.color = "#b5524a";
            deleteButton.textContent = "Delete pet";
            actions.appendChild(deleteButton);
            deleteButton.addEventListener("click", function () {
                if (!window.confirm("Delete " + editing.name + "? Their appointments, reminders, tasks and records will be deleted too.")) {
                    return;
                }
                PawfectData.write("pets", pets.filter(function (p) { return p.id !== editing.id; }));
                deleteButton.disabled = true;
                PawfectData.go("../MyPet/MyPet.html?msg=petdeleted").then(function () { deleteButton.disabled = false; });
            });
        }

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            message.textContent = "";

            var name = $("addpet-name").value.trim();
            var breed = $("addpet-breed").value.trim();
            var weight = $("addpet-weight").value;

            if (!name) { message.textContent = "Please enter your pet’s name."; return; }
            if (name.length > 30) { message.textContent = "Name is too long (max 30 characters)."; return; }
            if (breed.length > 40) { message.textContent = "Breed is too long (max 40 characters)."; return; }
            if (weight !== "" && (Number(weight) < 0 || Number(weight) > 500)) { message.textContent = "Please enter a realistic weight."; return; }
            if ($("addpet-dob").value && $("addpet-dob").value > new Date().toISOString().slice(0, 10)) {
                message.textContent = "The date of birth cannot be in the future.";
                return;
            }

            var duplicate = pets.some(function (p) {
                return (!editing || p.id !== editing.id) && p.name.toLowerCase() === name.toLowerCase();
            });
            if (duplicate) { message.textContent = "You already have a pet called " + name + "."; return; }

            var values = {
                name: name,
                species: $("addpet-species").value,
                breed: breed,
                gender: $("addpet-gender").value,
                dob: $("addpet-dob").value,
                weight: weight === "" ? null : Number(weight),
                colour: $("addpet-colour").value.trim(),
                microchip: $("addpet-microchip").value.trim(),
                description: $("addpet-desc").value.trim()
            };
            if (photoData) {
                values.photo = photoData;
            }

            var target;
            if (editing) {
                Object.assign(editing, values);
                target = backUrl(editing.name, editing.id) + (from === "profile" ? "&" : "?") + "msg=petupdated";
            } else {
                pets.push(Object.assign({ id: "new" + Date.now() }, values));
                target = backUrl(name, null) + "?msg=petadded";
            }
            PawfectData.write("pets", pets);
            saveButton.disabled = true;
            PawfectData.go(target).then(function () { saveButton.disabled = false; });
        });
    }, function () {});
})();
