(() => {
    const form = document.getElementById("login-form");

    if (!form) {
        return;
    }

    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const message = document.getElementById("login-message");
    const submitButton = form.querySelector('button[type="submit"]');
    let submitting = false;

    function showMessage(text, isError = true) {
        message.textContent = text;
        message.classList.toggle("is-error", isError);
        message.hidden = false;
    }

    function getPostLoginUrl() {
        const internalPaths = new Set([
            "Appointments/Appointmentconfirmed.html",
            "Appointments/Appointments.html",
            "Appointments/Reschedule.html",
            "Articles/Articles.html",
            "DailyCare/Addtask.html",
            "DailyCare/DailyCare.html",
            "Dashboard/Addpet.html",
            "Dashboard/Dashboard.html",
            "Diary/Diary.html",
            "Health/Health.html",
            "MyPet/MyPet.html",
            "Profile/Profile.html",
            "Reminders/Newreminder.html",
            "Reminders/Reminders.html"
        ]);
        const appRoot = new URL("../", window.location.href);
        const dashboardUrl = new URL("Dashboard/Dashboard.html", appRoot);
        const requested = new URLSearchParams(window.location.search).get("next");
        if (!requested) {
            return dashboardUrl.href;
        }

        try {
            const destination = new URL(requested, window.location.origin);
            const relativePath = destination.pathname.startsWith(appRoot.pathname)
                ? destination.pathname.slice(appRoot.pathname.length)
                : "";
            if (destination.origin === window.location.origin && internalPaths.has(relativePath)) {
                return destination.href;
            }
        } catch (error) {
            return dashboardUrl.href;
        }
        return dashboardUrl.href;
    }

    if (new URLSearchParams(window.location.search).get("registered") === "1") {
        showMessage("Your account is verified. Please log in.", false);
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submitting) {
            return;
        }
        message.hidden = true;

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        if (!email || !password) {
            showMessage("Enter your email and password.");
            return;
        }
        if (!emailInput.validity.valid) {
            showMessage("Enter a valid email address.");
            emailInput.focus();
            return;
        }

        submitting = true;
        submitButton.disabled = true;
        try {
            const data = await PawfectApi.request("/auth/login", {
                method: "POST",
                body: { email, password }
            });
            PawfectApi.saveSession(data);

            // admins go straight to the admin panel
            if (data.user.role === "admin") {
                window.location.replace(new URL("../Admin/Dashboard/Dashboard.html", window.location.href).href);
                return;
            }
            window.location.replace(getPostLoginUrl());
        } catch (error) {
            if (error.data && error.data.code === "unverified") {
                showMessage("Please verify your email first. Register again with this email to get a new code.");
            } else {
                showMessage(error.message);
            }
        } finally {
            submitting = false;
            submitButton.disabled = false;
        }
    });
})();
