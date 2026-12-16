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

// Testimonial slider: arrows / dots show two reviews at a time.
(() => {
  const section = document.querySelector(".ps-testi");
  if (!section) return;
  let reviews = [];
  try { reviews = JSON.parse(section.dataset.reviews); } catch { return; }
  const holder = document.querySelector("#psReviews");
  const dots = [...document.querySelectorAll("#psDots button")];
  const GOOGLE = holder.querySelector(".ps-g").innerHTML;
  let page = 2;

  const card = (r, index) => {
    const [name, role, count, ago, text, style, avatar] = r;
    const face = avatar ? `<img class="ps-av" src="${avatar}" alt="${name}" width="75" height="75">` : `<span class="ps-av ps-av-ph" aria-hidden="true">${name[0]}</span>`;
    const star = holder.querySelector(".ps-stars svg").outerHTML;
    return `<article class="ps-review${style === 2 ? " ps-review-b" : ""}" style="left:${index ? 658 : 80}px">${face}<div class="ps-g">${GOOGLE}</div><h3>${name}</h3><p class="ps-meta">${role} <b>${count}</b></p><div class="ps-stars">${star.repeat(5)}<span>${ago}</span></div><p class="ps-rtext">${text}</p></article>`;
  };
  const show = (p) => {
    page = (p + dots.length) % dots.length;
    holder.innerHTML = card(reviews[page], 0) + card(reviews[page + 1], 1);
    dots.forEach((d, i) => d.classList.toggle("on", i === page));
  };
  dots.forEach((d, i) => d.addEventListener("click", () => show(i)));
  document.querySelector("#psPrev").addEventListener("click", () => show(page - 1));
  document.querySelector("#psNext").addEventListener("click", () => show(page + 1));
})();
