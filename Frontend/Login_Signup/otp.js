(() => {
    const pendingKey = "pawfectPendingRegistration";
    const form = document.getElementById("otp-form");
    const message = document.getElementById("otp-message");
    const inputs = Array.from(document.querySelectorAll(".otp-input"));
    const countdown = document.getElementById("countdown");
    const resendButton = document.getElementById("resend-button");
    const verifyButton = document.getElementById("verify-button");
    const showCodeButton = document.getElementById("show-code-button");
    const devPanel = document.querySelector(".otp-dev");
    const devCode = document.getElementById("dev-code");
    const devCodeValue = document.getElementById("dev-code-value");
    let pending;
    let timer;
    let busy = false;

    function showMessage(text, isError = true) {
        message.textContent = text;
        message.classList.toggle("is-error", isError);
        message.hidden = false;
    }

    function readPending() {
        const stored = sessionStorage.getItem(pendingKey);
        return stored ? JSON.parse(stored) : null;
    }

    function savePending() {
        sessionStorage.setItem(pendingKey, JSON.stringify(pending));
    }

    function maskEmail(email) {
        const [local, domain] = email.split("@");
        const visible = local.length > 1 ? local[0] : "";
        return `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
    }

    // The "development OTP" box only appears while the backend has no email service
    // connected (it then sends the code back instead). With real emails it stays hidden.
    function updateCodeHelper() {
        if (pending.devOtp) {
            devCodeValue.textContent = pending.devOtp;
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
            clearInterval(timer);
            timer = undefined;
        }
    }

    function startTimer() {
        stopTimer();
        timer = window.setInterval(updateCountdown, 250);
        updateCountdown();
    }

    function updateCountdown() {
        const remaining = Math.max(0, Math.ceil((pending.expiresAt - Date.now()) / 1000));
        countdown.textContent = String(remaining);
        resendButton.disabled = remaining > 0;
        if (remaining === 0) {
            showMessage("This code has expired. Request a new code to continue.");
            stopTimer();
        }
    }

    // the server says this code can't be used any more: allow "resend" straight away
    function expireNow(text) {
        pending.expiresAt = Date.now();
        savePending();
        stopTimer();
        countdown.textContent = "0";
        resendButton.disabled = false;
        showMessage(text);
    }

    function clearInputs() {
        inputs.forEach(input => {
            input.value = "";
        });
        inputs[0].focus();
    }

    async function verifyCode() {
        if (busy || !pending) {
            return;
        }
        if (Date.now() >= pending.expiresAt) {
            updateCountdown();
            return;
        }

        const entered = inputs.map(input => input.value).join("");
        if (!/^\d{6}$/.test(entered)) {
            showMessage("Enter all six digits of the verification code.");
            return;
        }

        busy = true;
        verifyButton.disabled = true;
        try {
            await PawfectApi.request("/auth/verify-otp", {
                method: "POST",
                body: { email: pending.email, code: entered }
            });
            sessionStorage.removeItem(pendingKey);
            window.location.href = "login.html?registered=1";
            return;
        } catch (error) {
            clearInputs();
            const reason = error.data && error.data.code;
            if (reason === "expired" || reason === "too_many" || reason === "no_code") {
                expireNow(error.message);
            } else {
                showMessage(error.message);
            }
        }
        busy = false;
        verifyButton.disabled = false;
    }

    async function resendCode() {
        if (busy || Date.now() < pending.expiresAt) {
            return;
        }

        busy = true;
        resendButton.disabled = true;
        try {
            const data = await PawfectApi.request("/auth/resend-otp", {
                method: "POST",
                body: { email: pending.email }
            });
            pending.expiresAt = Date.now() + data.expires_in * 1000;
            pending.devOtp = data.dev_otp || null;
            savePending();
            updateCodeHelper();
            clearInputs();
            message.hidden = true;
            startTimer();
        } catch (error) {
            showMessage(error.message);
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

    function initialize() {
        try {
            pending = readPending();
            if (!pending || typeof pending.email !== "string") {
                verifyButton.disabled = true;
                resendButton.disabled = true;
                showMessage("There is no pending registration in this tab. Start again from the registration page.");
                return;
            }
        } catch (error) {
            verifyButton.disabled = true;
            resendButton.disabled = true;
            showMessage(`Could not load the pending registration: ${error.message}`);
            return;
        }

        document.getElementById("masked-email").textContent = maskEmail(pending.email);
        updateCodeHelper();
        inputs.forEach(input => {
            input.addEventListener("input", handleInput);
            input.addEventListener("paste", handlePaste);
            input.addEventListener("keydown", event => {
                const index = inputs.indexOf(input);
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
        if (!timer && Date.now() < pending.expiresAt) {
            timer = window.setInterval(updateCountdown, 250);
        }
        inputs[0].focus();
    }

    initialize();
})();
