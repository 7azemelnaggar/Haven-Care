(() => {
  const body = document.body;
  const themeButtons = document.querySelectorAll(".theme-toggle");
  const savedTheme = localStorage.getItem("haven-theme");

  if (savedTheme === "dark") body.classList.add("theme-dark");

  const updateThemeButtons = () => {
    const dark = body.classList.contains("theme-dark");
    themeButtons.forEach((button) => {
      button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      button.querySelector("span").textContent = dark ? "☀" : "☾";
    });
  };
  updateThemeButtons();

  themeButtons.forEach((button) => button.addEventListener("click", () => {
    body.classList.toggle("theme-dark");
    localStorage.setItem("haven-theme", body.classList.contains("theme-dark") ? "dark" : "light");
    updateThemeButtons();
  }));

  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");
  if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
      const open = navigation.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
    navigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        navigation.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
      }
    });
  }

  const filters = document.querySelectorAll(".filter-button");
  const cards = document.querySelectorAll(".doctor-card");
  const search = document.querySelector("#doctorSearch");
  let activeFilter = "all";
  const specialtyFilters = {
    primary: "Primary care",
    heart: "Cardiology",
    family: "Family medicine",
  };
  const requestedSpecialty = new URLSearchParams(location.search).get("specialty");
  if (requestedSpecialty && specialtyFilters[requestedSpecialty]) {
    activeFilter = specialtyFilters[requestedSpecialty];
    filters.forEach((button) => button.classList.toggle("selected", button.dataset.filter === activeFilter));
  }

  const filterDoctors = () => {
    const query = search ? search.value.trim().toLowerCase() : "";
    let visible = 0;
    cards.forEach((card) => {
      const matchesFilter = activeFilter === "all" || card.dataset.specialty === activeFilter;
      const matchesQuery = !query || `${card.dataset.name} ${card.dataset.specialty}`.toLowerCase().includes(query);
      const show = matchesFilter && matchesQuery;
      card.hidden = !show;
      if (show) visible += 1;
    });
    const emptyState = document.querySelector(".empty-state");
    if (emptyState) emptyState.hidden = visible > 0;
  };

  filterDoctors();
  filters.forEach((button) => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filters.forEach((filter) => filter.classList.toggle("selected", filter === button));
    filterDoctors();
  }));
  if (search) search.addEventListener("input", filterDoctors);

  const appointmentForm = document.querySelector("#appointmentForm");
  if (appointmentForm) {
    const dateInput = appointmentForm.querySelector('input[name="date"]');
    const today = new Date();
    const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateInput.min = localToday;
    appointmentForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!appointmentForm.reportValidity()) return;
      appointmentForm.hidden = true;
      document.querySelector(".form-success").hidden = false;
    });
  }

  // Sign-in form handling lives in auth.js
})();

// ---------- Header: signed-in state (Hi, name / Sign out) or a Sign in link ----------
(() => {
  const SESSION_KEY = "haven-session";
  const actions = document.querySelector(".header-actions");
  if (!actions) return;

  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY)); } catch { session = null; }
  const onAuthPage = Boolean(document.querySelector("#portalForm, #registerForm"));

  // Styles are injected here so styles.css (shared by the team) stays untouched.
  const style = document.createElement("style");
  style.textContent = `
    .auth-chip { align-items: center; display: flex; font-size: 12px; gap: 12px; }
    .auth-chip .auth-name { font-weight: 600; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .auth-chip .auth-name:hover { text-decoration: underline; }
    .auth-chip button, .auth-link { background: none; border: 1px solid currentColor; border-radius: 0; color: inherit; cursor: pointer; font: inherit; font-size: 12px; opacity: .85; padding: 9px 14px; transition: opacity .2s; }
    .auth-chip button:hover, .auth-link:hover { opacity: 1; }
    .main-nav .nav-account { display: none; }
    @media (max-width: 760px) {
      .main-nav .nav-account { display: block; }
      .auth-chip .auth-name { display: none; }
      .auth-chip button, .auth-link { font-size: 11px; padding: 7px 10px; }
    }`;
  document.head.append(style);

  const bookButton = actions.querySelector(".button");

  if (session && session.name) {
    const chip = document.createElement("div");
    chip.className = "auth-chip";
    const name = document.createElement("a");
    name.className = "auth-name";
    name.href = "my-appointments.html";
    name.title = "My appointments";
    name.textContent = `Hi, ${session.name.split(" ")[0]}`;
    const signOut = document.createElement("button");
    signOut.type = "button";
    signOut.textContent = "Sign out";
    signOut.addEventListener("click", () => {
      try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
      location.reload();
    });
    chip.append(name, signOut);
    actions.insertBefore(chip, bookButton);
    const nav = document.querySelector(".main-nav");
    if (nav && !nav.querySelector('[href="my-appointments.html"]')) {
      const accountLink = document.createElement("a");
      accountLink.className = "nav-account";
      accountLink.href = "my-appointments.html";
      accountLink.textContent = "My appointments";
      nav.append(accountLink);
    }
  } else if (!onAuthPage) {
    const link = document.createElement("a");
    link.className = "auth-link";
    link.href = "login.html";
    link.textContent = "Sign in";
    actions.insertBefore(link, bookButton);
  }
})();