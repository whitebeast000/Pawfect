(() => {
    const resetKey = "pawfectPendingPasswordReset";
    const resetPurpose = "password-reset";
    const verifiedLifetime = 10 * 60 * 1000;   // same as the 10-minute reset token on the server
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const step = document.body.dataset.resetStep;
    let timer;

    function showMessage(element, text, isError = true) {
        element.textContent = text;
        element.classList.toggle("is-error", isError);
        element.hidden = false;
    }

    function readResetState() {
        const stored = sessionStorage.getItem(resetKey);
        return stored ? JSON.parse(stored) : null;
    }

    function saveResetState(state) {
        sessionStorage.setItem(resetKey, JSON.stringify(state));
    }

    function validResetState(state, expectedStage) {
        return Boolean(
            state &&
            state.purpose === resetPurpose &&
            state.stage === expectedStage &&
            typeof state.email === "string" &&
            emailPattern.test(state.email)
        );
    }

    function clearResetState() {
        sessionStorage.removeItem(resetKey);
    }

    function maskEmail(email) {
        const [local, domain] = email.split("@");
        const visible = local[0] || "";
        return `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
    }

    /* ---------- Step 1: enter your email ---------- */
    function initializeEmailStep() {
        const form = document.getElementById("reset-email-form");
        const emailInput = document.getElementById("reset-email");
        const message = document.getElementById("reset-email-message");
        const submitButton = form.querySelector('button[type="submit"]');

        clearResetState();
        form.addEventListener("submit", async event => {
            event.preventDefault();
            message.hidden = true;
            const email = emailInput.value.trim().toLowerCase();
            if (!email) {
                showMessage(message, "Enter your email address.");
                return;
            }
            if (!emailInput.validity.valid || !emailPattern.test(email)) {
                showMessage(message, "Enter a valid email address.");
                emailInput.focus();
                return;
            }

            submitButton.disabled = true;
            try {
                // the server answers the same way whether or not the email exists
                const data = await PawfectApi.request("/auth/forgot-password", {
                    method: "POST",
                    body: { email }
                });
                saveResetState({
                    purpose: resetPurpose,
                    stage: "otp",
                    email,
                    expiresAt: Date.now() + data.expires_in * 1000,
                    devOtp: data.dev_otp || null
                });
                window.location.href = "reset_otp.html";
            } catch (error) {
                showMessage(message, error.message);
            } finally {
                submitButton.disabled = false;
            }
        });
    }

    /* ---------- Step 2: enter the 6-digit code ---------- */
    function initializeOtpStep() {
        const form = document.getElementById("reset-otp-form");
        const message = document.getElementById("reset-otp-message");
        const inputs = Array.from(document.querySelectorAll(".otp-input"));
        const countdown = document.getElementById("reset-countdown");
        const resendButton = document.getElementById("reset-resend-button");
        const verifyButton = document.getElementById("reset-verify-button");
        const showCodeButton = document.getElementById("reset-show-code-button");
        const devPanel = document.querySelector(".otp-dev");
        const devCode = document.getElementById("reset-dev-code");
        const devCodeValue = document.getElementById("reset-dev-code-value");
        let resetState;
        let busy = false;

        function redirectToEmailStep() {
            clearResetState();
            window.location.replace("forgot_password.html");
        }

        // the "development OTP" box only shows while the backend has no email service connected
        function updateCodeHelper() {
            if (resetState.devOtp) {
                devCodeValue.textContent = resetState.devOtp;
                devPanel.hidden = false;
            } else {
                devPanel.hidden = true;
                // a real email was sent: replace the "frontend-only demo" sentence
                const note = document.querySelector(".otp-demo-note");
                if (note) {
                    note.textContent = "We emailed you a 6-digit code. It can take a minute to arrive, so check your spam folder too.";
                }
            }
        }

        function stopTimer() {
            if (timer) {
                window.clearInterval(timer);
                timer = undefined;
            }
        }

        function startTimer() {
            stopTimer();
            timer = window.setInterval(updateCountdown, 250);
            updateCountdown();
        }

        function updateCountdown() {
            const remaining = Math.max(0, Math.ceil((resetState.expiresAt - Date.now()) / 1000));
            countdown.textContent = String(remaining);
            resendButton.disabled = remaining > 0;
            if (remaining === 0) {
                showMessage(message, "This code has expired. Resend a code to continue.");
                stopTimer();
            }
        }

        // the server says this code can't be used any more: allow "resend" straight away
        function expireNow(text) {
            resetState.expiresAt = Date.now();
            saveResetState(resetState);
            stopTimer();
            countdown.textContent = "0";
            resendButton.disabled = false;
            showMessage(message, text);
        }

        function clearInputs() {
            inputs.forEach(input => {
                input.value = "";
            });
            inputs[0].focus();
        }

        async function verifyCode() {
            if (busy) {
                return;
            }
            if (Date.now() >= resetState.expiresAt) {
                updateCountdown();
                return;
            }

            const entered = inputs.map(input => input.value).join("");
            if (!/^\d{6}$/.test(entered)) {
                showMessage(message, "Enter all six digits of the verification code.");
                return;
            }

            busy = true;
            verifyButton.disabled = true;
            try {
                const data = await PawfectApi.request("/auth/verify-reset-otp", {
                    method: "POST",
                    body: { email: resetState.email, code: entered }
                });
                // keep only what the next page needs: who, and the short-lived reset token
                saveResetState({
                    purpose: resetPurpose,
                    stage: "verified",
                    email: resetState.email,
                    resetToken: data.reset_token,
                    verifiedAt: Date.now()
                });
                window.location.href = "new_password.html";
                return;
            } catch (error) {
                clearInputs();
                const reason = error.data && error.data.code;
                if (reason === "expired" || reason === "too_many" || reason === "no_code") {
                    expireNow(error.message);
                } else {
                    showMessage(message, error.message);
                }
            }
            busy = false;
            verifyButton.disabled = false;
        }

        async function resendCode() {
            if (busy || Date.now() < resetState.expiresAt) {
                return;
            }

            busy = true;
            resendButton.disabled = true;
            try {
                const data = await PawfectApi.request("/auth/forgot-password", {
                    method: "POST",
                    body: { email: resetState.email }
                });
                resetState.expiresAt = Date.now() + data.expires_in * 1000;
                resetState.devOtp = data.dev_otp || null;
                saveResetState(resetState);
                updateCodeHelper();
                clearInputs();
                message.hidden = true;
                startTimer();
            } catch (error) {
                showMessage(message, error.message);
                resendButton.disabled = false;
            }
            busy = false;
        }

        function handleInput(event) {
            const input = event.currentTarget;
            input.value = input.value.replace(/\D/g, "").slice(-1);
            if (input.value) {
                const index = inputs.indexOf(input);
                if (index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }
            }
            message.hidden = true;
            if (inputs.every(box => box.value)) {
                verifyCode();
            }
        }

        function handlePaste(event) {
            const pasted = event.clipboardData.getData("text").trim();
            if (!/^\d{6}$/.test(pasted)) {
                return;
            }
            event.preventDefault();
            inputs.forEach((input, index) => {
                input.value = pasted[index];
            });
            message.hidden = true;
            inputs[inputs.length - 1].focus();
            verifyCode();
        }

        try {
            resetState = readResetState();
            if (!validResetState(resetState, "otp") || !Number.isFinite(resetState.expiresAt)) {
                redirectToEmailStep();
                return;
            }
        } catch (error) {
            redirectToEmailStep();
            return;
        }

        document.getElementById("reset-masked-email").textContent = maskEmail(resetState.email);
        updateCodeHelper();
        inputs.forEach((input, index) => {
            input.addEventListener("input", handleInput);
            input.addEventListener("paste", handlePaste);
            input.addEventListener("keydown", event => {
                if (event.key === "Backspace" && !input.value && index > 0) {
                    inputs[index - 1].focus();
                } else if (event.key === "ArrowLeft" && index > 0) {
                    inputs[index - 1].focus();
                } else if (event.key === "ArrowRight" && index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }
            });
        });
        form.addEventListener("submit", event => {
            event.preventDefault();
            verifyCode();
        });
        showCodeButton.addEventListener("click", () => {
            const isVisible = !devCode.hidden;
            devCode.hidden = isVisible;
            showCodeButton.setAttribute("aria-expanded", String(!isVisible));
            showCodeButton.textContent = isVisible ? "Show development OTP" : "Hide development OTP";
        });
        resendButton.addEventListener("click", resendCode);

        updateCountdown();
        if (!timer && Date.now() < resetState.expiresAt) {
            timer = window.setInterval(updateCountdown, 250);
        }
        inputs[0].focus();
    }

    /* ---------- Step 3: choose the new password ---------- */
    function initializePasswordStep() {
        const form = document.getElementById("new-password-form");
        const passwordInput = document.getElementById("new-password");
        const confirmInput = document.getElementById("confirm-new-password");
        const message = document.getElementById("new-password-message");

        let resetState;
        try {
            resetState = readResetState();
            if (
                !validResetState(resetState, "verified") ||
                typeof resetState.resetToken !== "string" ||
                !Number.isFinite(resetState.verifiedAt) ||
                Date.now() - resetState.verifiedAt > verifiedLifetime
            ) {
                clearResetState();
                window.location.replace("forgot_password.html");
                return;
            }
        } catch (error) {
            clearResetState();
            window.location.replace("forgot_password.html");
            return;
        }

        form.addEventListener("submit", async event => {
            event.preventDefault();
            message.hidden = true;
            const password = passwordInput.value;
            const confirmPassword = confirmInput.value;
            if (!password || !confirmPassword) {
                showMessage(message, "Complete both password fields.");
                return;
            }
            if (password.length < 8) {
                showMessage(message, "Your password must contain at least 8 characters.");
                passwordInput.focus();
                return;
            }
            if (password !== confirmPassword) {
                showMessage(message, "The passwords do not match.");
                confirmInput.focus();
                return;
            }

            const submitButton = form.querySelector('button[type="submit"]');
            submitButton.disabled = true;
            try {
                await PawfectApi.request("/auth/reset-password", {
                    method: "POST",
                    body: { reset_token: resetState.resetToken, password }
                });
                clearResetState();
                window.location.replace("login.html");
            } catch (error) {
                if (error.status === 400) {
                    // the reset token ran out: start again
                    clearResetState();
                    window.location.replace("forgot_password.html");
                    return;
                }
                showMessage(message, error.message);
            } finally {
                submitButton.disabled = false;
            }
        });
    }

    if (step === "email") {
        initializeEmailStep();
    } else if (step === "otp") {
        initializeOtpStep();
    } else if (step === "password") {
        initializePasswordStep();
    }

    window.addEventListener("pagehide", () => {
        if (timer) {
            window.clearInterval(timer);
        }
    });
})();
