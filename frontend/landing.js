// Department cards: loaded from GET /api/doctors. One card per specialty (photo of its top-rated
// doctor) and a last "Our team" card. Cards keep the Figma size and positions (254 x 373).
(async () => {
  const section = document.querySelector("#psCards");
  if (!section || !window.api) return;
  const LEFTS = [75, 367, 659, 951];
  const esc = window.api.esc;

  const card = (left, href, doctor, label) =>
    `<a class="ps-card" href="${esc(href)}" style="left:${left}px">` +
    (doctor.photo ? `<img src="${esc(doctor.photo)}" alt="${esc(doctor.name)}, ${esc(doctor.specialty)}" width="254" height="373">` : "") +
    `<span>${esc(label)}</span></a>`;

  try {
    const doctors = await window.api.get("/doctors");
    const byRating = [...doctors].sort((a, b) => (b.rating || 0) - (a.rating || 0));

    // Top-rated doctor of each specialty, in the order the specialties first appear.
    const leaders = [];
    for (const doctor of byRating) {
      if (!leaders.some((d) => d.specialty === doctor.specialty)) leaders.push(doctor);
    }
    const shown = leaders.slice(0, LEFTS.length - 1);
    const cards = shown.map((d, i) => card(LEFTS[i], `doctors.html?specialty=${encodeURIComponent(d.specialty)}`, d, d.specialty));

    // Last card: the whole team, pictured by the best-rated doctor not already shown.
    const teamPhoto = byRating.find((d) => !shown.includes(d)) || byRating[0];
    if (teamPhoto) cards.push(card(LEFTS[cards.length], "doctors.html", teamPhoto, "Our team"));

    if (!cards.length) throw new Error("No doctors yet");
    section.innerHTML = cards.join("");
  } catch {
    section.innerHTML = `<div class="ps-card" style="left:${LEFTS[0]}px;width:1130px"><span style="width:1130px">Departments could not be loaded. Please try again later.</span></div>`;
  } finally {
    section.removeAttribute("aria-busy");
  }
})();

// Testimonial slider: loaded from GET /api/reviews. Arrows / dots show two reviews at a time.
(async () => {
  const section = document.querySelector(".ps-testi");
  if (!section || !window.api) return;
  const esc = window.api.esc;
  const holder = document.querySelector("#psReviews");
  const dotsBox = document.querySelector("#psDots");
  const GOOGLE = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>';
  const STAR = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><polygon points="7.00,0.20 9.06,4.57 13.85,5.18 10.33,8.48 11.23,13.22 7.00,10.90 2.77,13.22 3.67,8.48 0.15,5.18 4.94,4.57" fill="#FFA500"/></svg>';
  const FIRST_PAGE = 2; // the Figma design opens on the third dot

  // "3 months ago" from the review's date
  const ago = (value) => {
    const days = Math.max(0, Math.floor((Date.now() - new Date(value)) / 86400000));
    const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"} ago`;
    if (days < 7) return days === 0 ? "today" : unit(days, "day");
    if (days < 30) return unit(Math.floor(days / 7), "week");
    if (days < 365) return unit(Math.floor(days / 30), "month");
    return unit(Math.floor(days / 365), "year");
  };

  // The right-hand card uses the design's second card style.
  const card = (r, slot) => {
    const name = esc(r.name);
    const face = r.avatar
      ? `<img class="ps-av" src="${esc(r.avatar)}" alt="${name}" width="75" height="75">`
      : `<span class="ps-av ps-av-ph" aria-hidden="true">${esc(r.name[0] || "")}</span>`;
    const stars = STAR.repeat(Math.round(Math.min(5, Math.max(0, r.rating || 0))));
    return `<article class="ps-review${slot ? " ps-review-b" : ""}" style="left:${slot ? 658 : 80}px">${face}<div class="ps-g">${GOOGLE}</div>` +
      `<h3>${name}</h3><p class="ps-meta">${esc(r.role)} <b>${esc(r.visits)} visit${r.visits === 1 ? "" : "s"}</b></p>` +
      `<div class="ps-stars" aria-label="${esc(r.rating)} out of 5 stars">${stars}<span>${ago(r.date)}</span></div><p class="ps-rtext">${esc(r.text)}</p></article>`;
  };

  try {
    const reviews = await window.api.get("/reviews");
    if (!reviews.length) throw new Error("No reviews yet");

    const pages = Math.max(1, reviews.length - 1); // each page shows reviews[page] and reviews[page + 1]
    dotsBox.innerHTML = Array.from({ length: pages }, (_, i) => `<button aria-label="Reviews ${i + 1}"></button>`).join("");
    const dots = [...dotsBox.querySelectorAll("button")];
    let page = 0;

    const show = (p) => {
      page = (p + pages) % pages;
      holder.innerHTML = reviews.slice(page, page + 2).map(card).join("");
      dots.forEach((d, i) => d.classList.toggle("on", i === page));
    };
    dots.forEach((d, i) => d.addEventListener("click", () => show(i)));
    document.querySelector("#psPrev").addEventListener("click", () => show(page - 1));
    document.querySelector("#psNext").addEventListener("click", () => show(page + 1));
    show(Math.min(FIRST_PAGE, pages - 1));
  } catch {
    holder.innerHTML = '<article class="ps-review" style="left:80px;width:1120px"><p class="ps-rtext" style="left:0;top:100px;width:1120px;text-align:center">Reviews could not be loaded. Please try again later.</p></article>';
  } finally {
    section.removeAttribute("aria-busy");
  }
})();
