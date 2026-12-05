// Profile.js - loads the logged-in person's details from the backend and saves changes.
(() => {
    const form = document.getElementById("user-profile");
    const nameInput = document.getElementById("full_name");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("ph_no");
    const cityInput = document.getElementById("city");
    const nameHeading = document.getElementById("profile-name");
    const saveButton = document.getElementById("save-changes");
    const passwordButton = document.getElementById("change-password");
    const photoButton = document.getElementById("profile-pic-changer");
    const profilePhoto = document.querySelector(".profile-img-container img");

    if (!form) {
        return;
    }

    // The email is the login, so it can only be read here.
    emailInput.readOnly = true;
    emailInput.title = "Your email can't be changed here.";

    // A small status line under the buttons (made here so the page design stays untouched).
    const status = document.createElement("p");
    status.style.cssText = "margin: 14px 0 0; font-size: 14px;";
    status.hidden = true;
    form.insertAdjacentElement("afterend", status);

    function showStatus(text, isError = false) {
        status.textContent = text;
        status.style.color = isError ? "#b5524a" : "#4f7d54";
        status.hidden = false;
    }

    function fillForm(user) {
        nameInput.value = user.name || "";
        emailInput.value = user.email || "";
        phoneInput.value = user.phone || "";
        cityInput.value = user.city || "";
        nameHeading.textContent = user.name || "";
        profilePhoto.src = user.avatar_url || "../Images/nav_bottom.jfif";
    }

    async function loadProfile() {
        // show what we already know straight away, then refresh from the server
        const known = PawfectApi.getUser();
        if (known) {
            fillForm(known);
        }
        try {
            const data = await PawfectApi.request("/profile", { auth: true });
            PawfectApi.saveUser(data.user);
            fillForm(data.user);
        } catch (error) {
            showStatus(error.message, true);
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        status.hidden = true;

        if (nameInput.value.trim().length < 2) {
            showStatus("Please enter your full name.", true);
            nameInput.focus();
            return;
        }

        saveButton.disabled = true;
        try {
            const data = await PawfectApi.request("/profile", {
                method: "PUT",
                auth: true,
                body: {
                    name: nameInput.value.trim(),
                    phone: phoneInput.value.trim(),
                    city: cityInput.value.trim()
                }
            });
            PawfectApi.saveUser(data.user);   // also updates the greeting on the dashboard
            fillForm(data.user);
            showStatus(data.message);
        } catch (error) {
            showStatus(error.message, true);
        } finally {
            saveButton.disabled = false;
        }
    });

    const photoInput = document.createElement("input");
    photoInput.type = "file";
    photoInput.accept = "image/*";
    photoInput.hidden = true;
    document.body.appendChild(photoInput);

    photoButton.addEventListener("click", () => photoInput.click());
    photoInput.addEventListener("change", async () => {
        const file = photoInput.files && photoInput.files[0];
        if (!file) return;

        photoButton.disabled = true;
        try {
            const avatarUrl = await PawfectData.imageToDataUrl(file);
            if (avatarUrl.length > 400000) {
                showStatus("That photo is too large. Choose a smaller image.", true);
                return;
            }
            const data = await PawfectApi.request("/profile", {
                method: "PUT",
                auth: true,
                body: {
                    name: nameInput.value.trim(),
                    phone: phoneInput.value.trim(),
                    city: cityInput.value.trim(),
                    avatar_url: avatarUrl
                }
            });
            PawfectApi.saveUser(data.user);
            fillForm(data.user);
            showStatus("Your profile photo has been updated.");
        } catch (error) {
            showStatus(error.message, true);
        } finally {
            photoButton.disabled = false;
            photoInput.value = "";
        }
    });

    /* ---------- Change password (a small popup) ---------- */
    function openPasswordPopup() {
        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:rgba(60,35,30,.45);display:flex;align-items:center;justify-content:center;z-index:2000;padding:16px;";
        overlay.innerHTML = `
            <form role="dialog" aria-modal="true" aria-label="Change password"
                  style="background:#fff8f3;border-radius:20px;padding:28px;width:100%;max-width:400px;font-family:inherit;">
                <h3 style="margin:0 0 16px;font-family:serif;font-size:24px;color:#6b4039;">Change password</h3>
                <label style="display:block;font-size:12px;font-weight:600;color:#8b5a50;margin-bottom:4px;">Current password</label>
                <input type="password" id="pw-current" autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:11px 14px;border:1px solid #e6d3ca;border-radius:12px;margin-bottom:12px;font:inherit;">
                <label style="display:block;font-size:12px;font-weight:600;color:#8b5a50;margin-bottom:4px;">New password (at least 8 characters)</label>
                <input type="password" id="pw-new" autocomplete="new-password" style="width:100%;box-sizing:border-box;padding:11px 14px;border:1px solid #e6d3ca;border-radius:12px;margin-bottom:12px;font:inherit;">
                <label style="display:block;font-size:12px;font-weight:600;color:#8b5a50;margin-bottom:4px;">Confirm new password</label>
                <input type="password" id="pw-confirm" autocomplete="new-password" style="width:100%;box-sizing:border-box;padding:11px 14px;border:1px solid #e6d3ca;border-radius:12px;margin-bottom:12px;font:inherit;">
                <p id="pw-message" style="margin:0 0 12px;font-size:13px;min-height:18px;"></p>
                <div style="display:flex;gap:10px;">
                    <button type="submit" id="pw-save" style="padding:11px 24px;border:none;border-radius:999px;background:#7a4a41;color:#fff;font:inherit;font-weight:600;cursor:pointer;">Save password</button>
                    <button type="button" id="pw-cancel" style="padding:11px 24px;border:1px solid #7a4a41;border-radius:999px;background:transparent;color:#7a4a41;font:inherit;font-weight:600;cursor:pointer;">Cancel</button>
                </div>
            </form>`;
        document.body.appendChild(overlay);

        const popupForm = overlay.querySelector("form");
        const current = overlay.querySelector("#pw-current");
        const next = overlay.querySelector("#pw-new");
        const confirm = overlay.querySelector("#pw-confirm");
        const message = overlay.querySelector("#pw-message");
        const saveBtn = overlay.querySelector("#pw-save");

        const onKey = event => { if (event.key === "Escape") close(); };
        const close = () => {
            document.removeEventListener("keydown", onKey);
            overlay.remove();
        };
        document.addEventListener("keydown", onKey);
        overlay.querySelector("#pw-cancel").addEventListener("click", close);
        overlay.addEventListener("click", event => { if (event.target === overlay) close(); });

        function popupMessage(text, isError = true) {
            message.textContent = text;
            message.style.color = isError ? "#b5524a" : "#4f7d54";
        }

        popupForm.addEventListener("submit", async event => {
            event.preventDefault();
            if (!current.value || !next.value || !confirm.value) {
                popupMessage("Please fill all three fields.");
                return;
            }
            if (next.value.length < 8) {
                popupMessage("Your new password must contain at least 8 characters.");
                return;
            }
            if (next.value !== confirm.value) {
                popupMessage("The new passwords do not match.");
                return;
            }

            saveBtn.disabled = true;
            try {
                await PawfectApi.request("/profile/password", {
                    method: "POST",
                    auth: true,
                    body: { current_password: current.value, new_password: next.value }
                });
                close();
                showStatus("Your password has been changed.");
            } catch (error) {
                popupMessage(error.message);
                saveBtn.disabled = false;
            }
        });

        current.focus();
    }

    passwordButton.addEventListener("click", openPasswordPopup);

    loadProfile();
})();
