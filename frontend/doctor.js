;(() => {
  const root = document.querySelector('#doctorProfile')
  if (!root) return

  const doctors = window.HAVEN_DOCTORS || []
  const id = new URLSearchParams(location.search).get('id')
  const doctor = doctors.find((d) => d.id === id)

  if (!doctor) {
    document.title = 'Doctor not found — Haven Care'
    root.innerHTML = `
      <div class="profile-missing">
        <p class="eyebrow">Doctor not found</p>
        <h1>We couldn’t find that profile.</h1>
        <p>The link may be incorrect. You can browse all of our doctors instead.</p>
        <a class="button button-dark" href="doctors.html">See all doctors <span>↗</span></a>
      </div>`
    return
  }

  document.title = `${doctor.name} — Haven Care`
  const stars =
    '★'.repeat(Math.round(doctor.rating)) +
    '☆'.repeat(5 - Math.round(doctor.rating))
  const bookUrl = `appointment.html?doctor=${encodeURIComponent(doctor.name)}&specialty=${encodeURIComponent(doctor.specialty)}`
  const related = doctors.filter(
    (d) => d.specialty === doctor.specialty && d.id !== doctor.id,
  )

  root.innerHTML = `
    <a class="back-link" href="doctors.html">← All doctors</a>
    <div class="profile-layout">
      <div class="profile-photo"><img src="${doctor.photo}" alt="${doctor.name}"></div>
      <div class="profile-info">
        <p class="eyebrow">${doctor.specialty}</p>
        <h1>${doctor.name}</h1>
        <p class="profile-title">${doctor.title} · ${doctor.years} years experience</p>
        <p class="profile-rating"><span class="stars">${stars}</span> <b>${doctor.rating.toFixed(1)}</b> (${doctor.reviews} patient reviews)</p>
        <p class="profile-bio">${doctor.bio}</p>

        <h2>Areas of focus</h2>
        <ul class="profile-chips">${doctor.focus.map((f) => `<li>${f}</li>`).join('')}</ul>

        <dl class="profile-facts">
          <div><dt>Clinic</dt><dd>${doctor.clinic}</dd></div>
          <div><dt>Available</dt><dd>${doctor.days}</dd></div>
          <div><dt>Languages</dt><dd>${doctor.languages}</dd></div>
          <div><dt>Training</dt><dd>${doctor.education}</dd></div>
        </dl>

        <div class="profile-actions">
          <a class="button button-dark" href="${bookUrl}">Book with ${doctor.name} <span>↗</span></a>
          <a class="button button-outline" href="doctors.html">Back to doctors</a>
        </div>
      </div>
    </div>
    ${
      related.length
        ? `
    <section class="profile-related">
      <p class="eyebrow">Also in ${doctor.specialty}</p>
      <div class="related-list">${related.map((d) => `<a href="doctor.html?id=${d.id}"><img src="${d.photo}" alt=""><span><strong>${d.name}</strong><small>${d.title} · ${d.years} years</small></span></a>`).join('')}</div>
    </section>`
        : ''
    }`
})()
