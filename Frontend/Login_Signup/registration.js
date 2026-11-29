(() => {
    const pendingKey = "pawfectPendingRegistration";
    const form = document.getElementById("registration-form");

    if (!form) {
        return;
    }

    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmInput = document.getElementById("confirm-password");
    const message = document.getElementById("registration-message");
    const submitButton = form.querySelector('button[type="submit"]');
    let submitting = false;

    function showMessage(text, isError = true) {
        message.textContent = text;
        message.classList.toggle("is-error", isError);
        message.hidden = false;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (submitting) {
            return;
        }
        message.hidden = true;

        const name = nameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;
        const confirmPassword = confirmInput.value;

        if (!name || !email || !password || !confirmPassword) {
            showMessage("Please complete every field.");
            return;
        }
        if (!emailInput.validity.valid) {
            showMessage("Enter a valid email address.");
            emailInput.focus();
            return;
        }
        if (password.length < 8) {
            showMessage("Your password must contain at least 8 characters.");
            passwordInput.focus();
            return;
        }
        if (password !== confirmPassword) {
            showMessage("The passwords do not match.");
            confirmInput.focus();
            return;
        }

        submitting = true;
        submitButton.disabled = true;
        try {
            // the backend creates the account and emails a 6-digit code
            const data = await PawfectApi.request("/auth/register", {
                method: "POST",
                body: { name, email, password }
            });

            // the OTP page only needs to know who is verifying and when the code runs out
            sessionStorage.setItem(pendingKey, JSON.stringify({
                name,
                email,
                expiresAt: Date.now() + data.expires_in * 1000,
                devOtp: data.dev_otp || null
            }));
            window.location.href = "otp.html";
        } catch (error) {
            showMessage(error.message);
        } finally {
            submitting = false;
            submitButton.disabled = false;
        }
    });
})();
