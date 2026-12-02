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

    // (no extra request here: any page that loads data is told by the server if the login is no longer valid)
})();
