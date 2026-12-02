// MyPet.js - the "My Pets" list, loaded from the backend

const petsContainer = document.getElementById("pets-container");
const petTemplate = document.getElementById("pet-template");

// "2 years", "8 months" ... worked out from the date of birth
function ageText(dob) {
    if (!dob) {
        return "";
    }
    const months = Math.floor((Date.now() - new Date(dob + "T00:00:00")) / (1000 * 60 * 60 * 24 * 30.44));
    if (months < 0) {
        return "";
    }
    if (months < 12) {
        return months + (months === 1 ? " month" : " months");
    }
    const years = Math.floor(months / 12);
    return years + (years === 1 ? " year" : " years");
}

function detailsOf(pet) {
    const parts = [];
    if (ageText(pet.dob)) {
        parts.push("Age: " + ageText(pet.dob));
    }
    if (pet.weight) {
        parts.push("Weight: " + pet.weight + " kg");
    }
    return parts.join(" · ") || pet.species;
}

function renderPets(list) {
    if (!petsContainer || !petTemplate) {
        console.error("Pet container or pet template was not found.");
        return;
    }

    petsContainer.innerHTML = "";

    if (list.length === 0) {
        const empty = document.createElement("p");
        empty.style.cssText = "grid-column: 1 / -1; color: #8f6b64;";
        empty.innerHTML = 'You have no pets yet. <a href="../AddPet/addpet.html">Add your first pet</a>.';
        petsContainer.appendChild(empty);
        return;
    }

    list.forEach(function (pet) {
        const card = petTemplate.content.cloneNode(true);

        const image = card.querySelector(".pet-image");
        image.src = pet.image;
        image.alt = pet.name;

        card.querySelector(".pet-name").textContent = pet.name;
        card.querySelector(".pet-breed").textContent = pet.breed;
        card.querySelector(".pet-status").textContent = pet.status;
        card.querySelector(".pet-details").textContent = pet.details;

        const profileLink = card.querySelector(".view-profile");
        profileLink.href = pet.profileUrl;

        petsContainer.appendChild(card);
    });
}

if (petsContainer && PawfectData.read("pets").length === 0) {
    petsContainer.innerHTML = '<p style="grid-column: 1 / -1; color: #8f6b64;">Loading your pets…</p>';
}

PawfectData.ready([]).then(function () {
    renderPets(PawfectData.read("pets").map(function (pet) {
        return {
            name: pet.name,
            breed: pet.breed || pet.species,
            details: detailsOf(pet),
            status: pet.status,
            image: pet.photo || "../Images/avatar.jpg",
            profileUrl: "../PetProfile/petprofile.html?pet=" + encodeURIComponent(pet.name) + "&id=" + pet.id
        };
    }));
}, function () {});
