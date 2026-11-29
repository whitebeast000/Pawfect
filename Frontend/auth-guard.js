(() => {
    const loginUrl = new URL("Login_Signup/login.html", document.currentScript.src);

    // not logged in (or token expired) -> go to the login page, then come back here
    function requireSession() {
        if (window.PawfectApi && PawfectApi.isLoggedIn()) {
            return true;
        }

        const requestedUrl = new URL(window.location.href);
        const next = `${requestedUrl.pathname}${requestedUrl.search}${requestedUrl.hash}`;
        loginUrl.searchParams.set("next", next);
        window.location.replace(loginUrl.href);
        return false;
    }

    if (!requireSession()) {
        return;
    }

    window.addEventListener("pageshow", requireSession);
    window.addEventListener("popstate", requireSession);

    // ask the server too: the account may have been blocked or the token cancelled
    PawfectApi.request("/auth/me", { auth: true })
        .then(data => PawfectApi.saveUser(data.user))
        .catch(error => {
            if (error.status === 401) {
                PawfectApi.clearSession();
                requireSession();
            }
            // if the server is just unreachable we keep the person on the page
        });
})();
