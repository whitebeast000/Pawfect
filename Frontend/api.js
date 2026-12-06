/* =========================================================
   api.js - the ONE place that talks to the PHP backend.
   Put this file in Frontend/ (next to navbar.js and auth-guard.js).
   It must be loaded BEFORE auth-guard.js and before the login scripts.
   ========================================================= */
(() => {
    // While building: your local PHP server.
    // After deploying: change this to your Render address,
    // e.g. "https://pawfect-api.onrender.com" (no slash at the end).
    // The backend address.
    //  - on your own computer (Live Server) it is the local PHP server;
    //  - on the live website it is your Render address. After you create the
    //    Render service, paste its address on the PRODUCTION line (no slash at the end).
    // the folder this file is in (the Frontend folder), to find the login page from any page
    const APP_ROOT = document.currentScript ? new URL(".", document.currentScript.src).href : "/";

    // Your Render server. Copy its address from the top of your service page in Render
    // (no slash at the end). The website uses it everywhere, also while you work on your PC.
    const PRODUCTION_API_URL = "https://pawfect-backend-jhse.onrender.com";

    // Only if you start the backend yourself on your PC (php -S ...) and want to use that
    // instead of Render: set this to true.
    const USE_LOCAL_BACKEND = false;
    const LOCAL_API_URL = "http://127.0.0.1:8000";

    const API_URL = USE_LOCAL_BACKEND && ["localhost", "127.0.0.1"].includes(window.location.hostname)
        ? LOCAL_API_URL
        : PRODUCTION_API_URL;

    const TOKEN_KEY = "pawfectToken";      // the login token
    const USER_KEY = "pawfectUser";        // name, email, role ... of the logged-in user
    const NAME_KEY = "pawfect_user_name";  // the dashboard greeting already reads this one

    // Render's free servers go to sleep when nobody uses them and need up to a minute to wake up.
    // If an answer takes longer than 4 seconds, say so instead of looking frozen.
    function showWakeNotice() {
        if (document.getElementById("pawfect-wake-notice") || !document.body) return;
        const box = document.createElement("div");
        box.id = "pawfect-wake-notice";
        box.setAttribute("role", "status");
        box.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:5000;padding:12px 16px;text-align:center;" +
            "background:#f6e6c8;color:#6b4a14;font:14px Arial,sans-serif;";
        box.textContent = "Waking up the server… free hosting sleeps when it is not used. This can take up to a minute, please wait.";
        document.body.appendChild(box);
    }
    function hideWakeNotice() {
        const box = document.getElementById("pawfect-wake-notice");
        if (box) box.remove();
    }

    class ApiError extends Error {
        constructor(message, status, data = {}) {
            super(message);
            this.status = status;   // 0 = server not reachable
            this.data = data;       // e.g. data.code === "expired"
        }
    }

    function getToken() {
        return localStorage.getItem(TOKEN_KEY);
    }

    // true if there is a token that has not expired yet
    function isLoggedIn() {
        const token = getToken();
        if (!token) {
            return false;
        }
        try {
            const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
            return payload.exp * 1000 > Date.now();
        } catch (error) {
            return false;
        }
    }

    function saveUser(user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        try {
            localStorage.setItem(NAME_KEY, user.name);
        } catch (error) {
            // greeting just falls back to its default
        }
    }

    function saveSession(data) {
        localStorage.setItem(TOKEN_KEY, data.token);
        saveUser(data.user);
    }

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem(USER_KEY));
        } catch (error) {
            return null;
        }
    }

    function clearSession() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(USER_KEY);
        Object.keys(sessionStorage).filter(key => key.startsWith("pawfectCache:")).forEach(key => sessionStorage.removeItem(key));
        try {
            localStorage.removeItem(NAME_KEY);
        } catch (error) {
            // nothing to do
        }
    }

    // request("/auth/login", { method: "POST", body: {...} })
    // add  auth: true  for pages that need the user to be logged in
    async function request(path, { method = "GET", body, auth = false } = {}) {
        const headers = { "Content-Type": "application/json" };
        if (auth && getToken()) {
            headers.Authorization = `Bearer ${getToken()}`;
        }

        let response;
        const wakeTimer = setTimeout(showWakeNotice, 4000);
        try {
            response = await fetch(API_URL + path, {
                method,
                headers,
                body: body === undefined ? undefined : JSON.stringify(body)
            });
        } catch (error) {
            // the technical hint goes to the browser Console (F12), the person sees the short message
            console.error(
                `Pawfect: could not reach ${API_URL}${path} from ${window.location.origin}. ` +
                `1) Is the backend running? 2) Is "${window.location.origin}" listed in ALLOWED_ORIGINS in Backend/.env? ` +
                `3) Is API_URL in api.js correct?`
            );
            throw new ApiError("Could not reach the server. Check your internet and try again.", 0);
        } finally {
            clearTimeout(wakeTimer);
            hideWakeNotice();
        }

        let data = {};
        try {
            data = await response.json();
        } catch (error) {
            // the server sent no JSON; keep data empty
        }

        if (response.status === 401 && auth && !window.location.pathname.includes("/Login_Signup/")) {
            // the login ran out (or the account was blocked): back to the login page
            clearSession();
            const here = window.location.pathname + window.location.search;
            window.location.replace(new URL("Login_Signup/login.html", APP_ROOT).href + "?next=" + encodeURIComponent(here));
        }

        if (!response.ok) {
            throw new ApiError(data.error || "Something went wrong. Please try again.", response.status, data);
        }
        return data;
    }

    window.PawfectApi = { API_URL, ApiError, request, isLoggedIn, getToken, getUser, saveSession, saveUser, clearSession };
})();

/* =========================================================
   PawfectData - the pages keep their own read() / write() style, but the data
   now lives on the backend.

     PawfectData.ready(["pets", "appointments"]).then(start);   // load first
     PawfectData.read("appointments")                           // an array, like before
     PawfectData.write("appointments", list)                    // saves the changes
     PawfectData.go("Appointments.html?msg=added")              // saves, THEN changes page

   Each page still builds objects in its own shape (pet name, "08:00", doneDate ...).
   The KINDS table below is the only place that translates them to the database.
   ========================================================= */
(() => {
    const cache = {};      // name -> array of items in the page's own shape
    const snapshot = {};   // name -> { id: JSON text as last saved on the server }
    let vets = [];
    let chain = Promise.resolve();
    let lastError = null;

    const isServerId = id => /^\d+$/.test(String(id));
    const text = value => (value === null || value === undefined ? "" : String(value));
    const clean = object => {   // drop keys the page never set
        Object.keys(object).forEach(key => object[key] === undefined && delete object[key]);
        return object;
    };

    // pet <-> id
    let namesFrom = null;   // while a fresh list is being translated, pet names come from it
    const petList = () => namesFrom || cache.pets || [];
    const petName = id => {
        const pet = petList().find(p => String(p.id) === String(id));
        return pet ? pet.name : "";
    };
    const petId = item => {
        if (item.petId && isServerId(item.petId)) {
            const stillThere = petList().some(p => String(p.id) === String(item.petId));
            if (stillThere && (!item.pet || petName(item.petId) === item.pet)) return Number(item.petId);
        }
        if (!item.pet || item.pet === "all") return null;
        const pet = petList().find(p => p.name.toLowerCase() === String(item.pet).toLowerCase());
        return pet && isServerId(pet.id) ? Number(pet.id) : null;
    };
    const vetName = id => {
        const vet = vets.find(v => String(v.id) === String(id));
        return vet ? vet.full_name : "";
    };
    const vetId = name => {
        const vet = vets.find(v => v.full_name === name);
        return vet ? vet.id : null;
    };

    const KINDS = {
        pets: {
            path: "/pets",
            fromServer: r => ({
                id: String(r.id), name: r.name, species: r.species, breed: text(r.breed),
                gender: text(r.gender), dob: text(r.date_of_birth), weight: r.weight_kg,
                colour: text(r.colour), microchip: text(r.microchip_no), description: text(r.description),
                photo: text(r.photo_url), status: r.health_status || "Healthy"
            }),
            toServer: i => clean({
                name: i.name, species: i.species, breed: i.breed,
                gender: i.gender, date_of_birth: i.dob, weight_kg: i.weight,
                colour: i.colour, microchip_no: i.microchip, description: i.description,
                photo_url: i.photo
            })
        },
        appointments: {
            path: "/appointments",
            fromServer: r => ({
                id: String(r.id), petId: String(r.pet_id), pet: petName(r.pet_id), vet: text(r.vet_name),
                date: r.appointment_date, time: r.appointment_time, reason: text(r.reason), status: r.status
            }),
            toServer: i => ({
                pet_id: petId(i), vet_id: vetId(i.vet), appointment_date: i.date, appointment_time: i.time,
                reason: i.reason, status: i.status || "scheduled"
            })
        },
        care: {
            path: "/care",
            fromServer: r => ({
                id: String(r.id), petId: r.pet_id ? String(r.pet_id) : "", pet: r.pet_id ? petName(r.pet_id) : "",
                name: r.name, category: r.category, time: text(r.task_time), doneDate: text(r.last_done_date)
            }),
            toServer: i => ({
                pet_id: petId(i), name: i.name, category: i.category,
                task_time: i.time || null, last_done_date: i.doneDate || null
            })
        },
        reminders: {
            path: "/reminders",
            fromServer: r => ({
                id: String(r.id), petId: r.pet_id ? String(r.pet_id) : "", pet: r.pet_id ? petName(r.pet_id) : "",
                type: r.type || "other", name: r.name, details: text(r.details),
                date: r.remind_date, time: text(r.remind_time), done: !!r.is_done
            }),
            toServer: i => ({
                pet_id: petId(i), type: i.type || "other", name: i.name, details: i.details || "",
                remind_date: i.date, remind_time: i.time || null, is_done: !!i.done
            })
        },
        health: {
            path: "/health-records",
            fromServer: r => ({
                id: String(r.id), petId: String(r.pet_id), pet: petName(r.pet_id), type: r.type,
                title: r.title, date: r.record_date, nextDue: text(r.next_due), notes: text(r.notes)
            }),
            toServer: i => ({
                pet_id: petId(i), type: ["vaccination", "checkup", "medication"].includes(i.type) ? i.type : "other",
                title: i.title, record_date: i.date, next_due: i.nextDue || null, notes: i.notes || ""
            })
        },
        weights: {
            path: "/weights",
            fromServer: r => ({ id: String(r.id), petId: String(r.pet_id), pet: petName(r.pet_id), date: r.recorded_on, weight: r.weight_kg }),
            toServer: i => ({ pet_id: petId(i), recorded_on: i.date, weight_kg: Number(i.weight) })
        },
        diary: {
            path: "/diary",
            fromServer: r => ({
                id: String(r.id), petId: String(r.pet_id), pet: petName(r.pet_id), title: r.title,
                text: text(r.content), mood: text(r.mood), date: r.entry_date, photo: text(r.photo_url)
            }),
            toServer: i => clean({
                pet_id: petId(i), title: i.title, content: i.text || "", mood: i.mood || null,
                entry_date: i.date || null, photo_url: i.photo
            })
        }
    };

    function banner(message) {
        let box = document.getElementById("pawfect-data-banner");
        if (!box) {
            box = document.createElement("div");
            box.id = "pawfect-data-banner";
            box.setAttribute("role", "alert");
            box.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:5000;padding:12px 16px;text-align:center;" +
                "background:#f4d6d3;color:#8f2f27;font:14px Arial,sans-serif;cursor:pointer;";
            box.addEventListener("click", () => box.remove());
            document.body.appendChild(box);
        }
        box.textContent = message + "  (click to close)";
    }

    /* ----- a saved copy of my data, so the next page appears instantly -----
       It lives in this browser tab only (sessionStorage) and is thrown away at log out.
       After a page is shown from the copy, the fresh data is fetched quietly for the next page. */
    const storeKey = () => (PawfectApi.getUser() ? "pawfectCache:" + PawfectApi.getUser().id : null);

    function readStore() {
        try { return JSON.parse(sessionStorage.getItem(storeKey())) || null; } catch (error) { return null; }
    }
    function writeStore(store) {
        try { sessionStorage.setItem(storeKey(), JSON.stringify(store)); } catch (error) { clearStore(); }
    }
    function clearStore() {
        try { sessionStorage.removeItem(storeKey()); } catch (error) { /* nothing to clear */ }
    }
    // after a save: keep the copy in step (other lists mention pet names, so a pet change drops them)
    function persist(name) {
        const store = readStore() || { items: {}, vets: vets };
        if (name === "pets") store.items = {};
        store.items[name] = cache[name];
        writeStore(store);
    }

    let pendingSaves = 0;

    // the page's own name for a list -> the name the backend uses
    const SERVER_NAME = { health: "health-records" };
    const serverName = name => SERVER_NAME[name] || name;

    async function fetchBundle(wanted) {
        const data = await PawfectApi.request("/bundle?names=" + wanted.map(serverName).join(","), { auth: true });
        if (data.user) PawfectApi.saveUser(data.user);
        return data;
    }

    // server rows -> items in the page's own shape (without touching what the page is using)
    function translate(data, wanted) {
        const items = {};
        namesFrom = data.pets.map(KINDS.pets.fromServer);
        items.pets = namesFrom;
        wanted.filter(name => name !== "pets").forEach(name => { items[name] = data[serverName(name)].map(KINDS[name].fromServer); });
        namesFrom = null;
        return items;
    }

    function useItems(items, wanted) {
        wanted.forEach(name => {
            cache[name] = items[name];
            snapshot[name] = {};
            cache[name].forEach(item => { snapshot[name][item.id] = JSON.stringify(KINDS[name].toServer(item)); });
        });
    }

    async function refreshQuietly(wanted) {
        try {
            const data = await fetchBundle(wanted);
            if (pendingSaves > 0) return;   // the person is saving something right now
            const fresh = translate(data, wanted);
            const store = readStore() || { items: {}, vets: [] };
            let changed = false;
            wanted.forEach(name => {
                if (JSON.stringify(store.items[name]) !== JSON.stringify(fresh[name])) { store.items[name] = fresh[name]; changed = true; }
            });
            if (data.vets && JSON.stringify(store.vets) !== JSON.stringify(data.vets)) { store.vets = data.vets; changed = true; }
            if (changed) writeStore(store);
        } catch (error) {
            // not shown: the page already works from its copy
        }
    }

    async function ready(names) {
        const wanted = Array.from(new Set(["pets", ...names]));   // pets always come first
        const store = readStore();
        const needVets = wanted.includes("appointments");

        // 1. a saved copy exists: show the page right away, refresh quietly
        if (store && wanted.every(name => Array.isArray(store.items[name])) && (!needVets || Array.isArray(store.vets))) {
            vets = store.vets || vets;
            useItems(store.items, wanted);
            refreshQuietly(wanted);
            return;
        }

        // 2. first time: ONE request for everything this page needs
        try {
            const data = await fetchBundle(wanted);
            vets = data.vets || vets;
            const items = translate(data, wanted);
            useItems(items, wanted);

            const saved = readStore() || { items: {}, vets: [] };
            wanted.forEach(name => { saved.items[name] = items[name]; });
            saved.vets = vets;
            writeStore(saved);
        } catch (error) {
            banner("Could not load your data: " + error.message);
            throw error;
        }
    }

    const read = name => cache[name] || [];

    /* ----- saving (the page hands over the whole list; we send only what changed) ----- */
    async function sync(name, list) {
        const kind = KINDS[name];
        const before = snapshot[name] || {};
        const keep = new Set();

        for (const item of list) {
            const body = kind.toServer(item);
            if (!isServerId(item.id)) {
                const response = await PawfectApi.request(kind.path, { method: "POST", auth: true, body });
                Object.assign(item, kind.fromServer(response.item));
            } else if (before[item.id] !== JSON.stringify(body)) {
                const response = await PawfectApi.request(`${kind.path}/${item.id}`, { method: "PUT", auth: true, body });
                Object.assign(item, kind.fromServer(response.item));
            }
            before[item.id] = JSON.stringify(kind.toServer(item));
            keep.add(String(item.id));
        }
        for (const id of Object.keys(before)) {
            if (!keep.has(id)) {
                await PawfectApi.request(`${kind.path}/${id}`, { method: "DELETE", auth: true });
                delete before[id];
            }
        }
        snapshot[name] = before;
    }

    function write(name, list) {
        cache[name] = list;
        pendingSaves++;
        chain = chain.then(() => sync(name, list)).then(() => persist(name)).catch(error => {
            lastError = error;
            clearStore();   // the next page loads from the server again
            banner("Could not save: " + error.message);
        }).then(() => { pendingSaves--; });
    }

    // waits until everything is saved; throws if a save failed
    function flush() {
        return chain.then(() => {
            if (lastError) {
                const error = lastError;
                lastError = null;
                throw error;
            }
        });
    }

    // save, THEN open the next page (target can be a text or a function that returns one)
    function go(target) {
        return flush().then(() => {
            window.location.href = typeof target === "function" ? target() : target;
        }).catch(() => { /* the banner already shows the problem; stay on the page */ });
    }

    /* ----- dropdowns ----- */
    // keeps the options with value "" and "all", fills the pets in between
    function fillPets(select) {
        const keep = Array.from(select.options).filter(o => o.value === "" || o.value === "all");
        const current = select.value;
        select.innerHTML = "";
        keep.filter(o => o.value === "").forEach(o => select.appendChild(o));
        read("pets").forEach(pet => {
            const option = document.createElement("option");
            option.value = pet.name;
            option.textContent = pet.name;
            select.appendChild(option);
        });
        keep.filter(o => o.value === "all").forEach(o => select.appendChild(o));
        select.value = current && Array.from(select.options).some(o => o.value === current) ? current : (keep[0] ? keep[0].value : "");
    }

    function fillVets(select) {
        const placeholder = Array.from(select.options).filter(o => o.value === "");
        select.innerHTML = "";
        placeholder.forEach(o => select.appendChild(o));
        vets.forEach(vet => {
            const option = document.createElement("option");
            option.value = vet.full_name;
            option.textContent = vet.full_name;
            select.appendChild(option);
        });
    }

    // turns a chosen photo into a small JPEG text (max 400 px) that can be saved with the record
    function imageToDataUrl(file, maxSide = 400) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error("Could not read that image."));
            reader.onload = () => {
                const image = new Image();
                image.onerror = () => reject(new Error("That file is not a picture."));
                image.onload = () => {
                    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
                    const canvas = document.createElement("canvas");
                    canvas.width = Math.round(image.width * scale);
                    canvas.height = Math.round(image.height * scale);
                    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL("image/jpeg", 0.8));
                };
                image.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    window.PawfectData = { ready, read, write, flush, go, fillPets, fillVets, banner, imageToDataUrl, forget: clearStore };
})();


/* =========================================================
   PawfectProfiles - builds the "pet profile" view used by the Pet Profile,
   Weight tracking and Vaccination pages from the backend data:
   an object keyed by pet name, with age, weights, vaccine records, activity ...
   ========================================================= */
(() => {
    const formatShort = iso => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

    // "2024-05-12" -> { age: 2, ageUnit: "years" }
    function ageParts(dob) {
        if (!dob) return {};
        const months = Math.max(0, Math.floor((Date.now() - new Date(dob + "T00:00:00")) / (1000 * 60 * 60 * 24 * 30.44)));
        return months < 12 ? { age: months, ageUnit: "months" } : { age: Math.floor(months / 12), ageUnit: "years" };
    }

    // the other way round, for the edit form (age + unit -> an approximate birth date)
    function ageToDob(age, unit) {
        const date = new Date();
        if (unit === "months") date.setMonth(date.getMonth() - age);
        else date.setFullYear(date.getFullYear() - age);
        return date.toISOString().slice(0, 10);
    }

    function build(pet) {
        const mine = name => PawfectData.read(name).filter(item => String(item.petId) === String(pet.id));
        const weights = mine("weights").map(w => ({ id: w.id, date: w.date, weight: w.weight }));
        const vaccineRecords = mine("health").filter(h => h.type === "vaccination")
            .map(h => ({ id: h.id, vaccine: h.title, given: h.date, due: h.nextDue || h.date }));
        const visits = mine("appointments").filter(a => a.status === "completed");

        const activity = [
            ...mine("health").filter(h => h.type !== "vaccination").map(h => ({ icon: h.type === "medication" ? "✚" : "◷", title: h.title, date: formatShort(h.date), sortDate: h.date })),
            ...visits.map(a => ({ icon: "◷", title: a.reason || "Vet visit", date: formatShort(a.date), sortDate: a.date })),
            ...mine("diary").map(d => ({ icon: "✎", title: d.title, date: formatShort(d.date), sortDate: d.date }))
        ];

        const parts = ageParts(pet.dob);
        return {
            id: pet.id, name: pet.name, breed: pet.breed || pet.species, species: pet.species,
            age: parts.age, ageUnit: parts.ageUnit || "years", dob: pet.dob,
            gender: pet.gender || "", color: pet.colour || "", photo: pet.photo || "",
            microchip: pet.microchip || "", description: pet.description || "",
            status: pet.status || "Healthy", health: pet.status === "Needs attention" ? "Needs attention" : "Good",
            weight: pet.weight === null || pet.weight === undefined ? undefined : pet.weight,
            vaccinations: vaccineRecords.length, vetVisits: visits.length,
            activity, weights, vaccineRecords
        };
    }

    async function load() {
        await PawfectData.ready(["weights", "health", "appointments", "diary"]);
        const pets = {};
        PawfectData.read("pets").forEach(pet => { pets[pet.name] = build(pet); });
        return { pets };
    }

    // a new weight, or a changed weight for a date that already has one
    async function saveWeight(petId, date, weight, existing) {
        const body = { pet_id: Number(petId), recorded_on: date, weight_kg: Number(weight) };
        const path = existing && existing.id ? "/weights/" + existing.id : "/weights";
        const response = await PawfectApi.request(path, { method: existing && existing.id ? "PUT" : "POST", auth: true, body });
        PawfectData.forget();   // the saved copy of my data is out of date now
        return { id: response.item.id, date: response.item.recorded_on, weight: response.item.weight_kg };
    }

    async function addVaccine(petId, vaccine, given, due) {
        const response = await PawfectApi.request("/health-records", {
            method: "POST", auth: true,
            body: { pet_id: Number(petId), type: "vaccination", title: vaccine, record_date: given, next_due: due || null }
        });
        const row = response.item;
        PawfectData.forget();
        return { id: row.id, vaccine: row.title, given: row.record_date, due: row.next_due || row.record_date };
    }

    async function updatePet(petId, fields) {
        const row = (await PawfectApi.request("/pets/" + petId, { method: "PUT", auth: true, body: fields })).item;
        PawfectData.forget();
        return row;
    }

    window.PawfectProfiles = { load, saveWeight, addVaccine, updatePet, ageParts, ageToDob };
})();
