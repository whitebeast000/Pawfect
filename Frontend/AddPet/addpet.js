// addpet.js - the "Add a pet" form (opened from My Pets), saved on the backend
(function () {
    "use strict";

    var form = document.querySelector("form.addpet-card");
    if (!form) {
        return;
    }

    function $(id) { return document.getElementById(id); }

    var photoInput = $("addpet-photo");
    var preview = form.querySelector(".addpet-photo-frame img");
    var saveButton = form.querySelector('button[type="submit"]');
    var photoData;   // undefined = no photo chosen

    // The page was designed with sample values filled in. Start with an empty form.
    ["addpet-name", "addpet-breed", "addpet-dob", "addpet-weight", "addpet-colour", "addpet-microchip", "addpet-desc"]
        .forEach(function (id) { $(id).value = ""; });

    // a small line for messages, just above the buttons
    var message = document.createElement("p");
    message.style.cssText = "margin: 0 0 12px; font-size: 14px; color: #b5524a; min-height: 18px;";
    form.querySelector(".addpet-actions").insertAdjacentElement("beforebegin", message);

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

            var pets = PawfectData.read("pets");
            var duplicate = pets.some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); });
            if (duplicate) { message.textContent = "You already have a pet called " + name + "."; return; }

            var pet = {
                id: "new" + Date.now(),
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
                pet.photo = photoData;
            }

            pets.push(pet);
            PawfectData.write("pets", pets);
            saveButton.disabled = true;
            PawfectData.go("../MyPet/MyPet.html?msg=petadded").then(function () { saveButton.disabled = false; });
        });
    }, function () {});
})();
