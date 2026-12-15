// Doctor profile: loads one doctor from the API by its database id (doctor.html?id=<_id>),
// then the other doctors in the same specialty.
;(() => {
  const root = document.querySelector('#doctorProfile')
  if (!root) return

  const { esc } = window.api
  const id = new URLSearchParams(location.search).get('id') || ''

  const isImageUrl = (url) => /^https?:\/\//i.test(url || '')
  const initials = (name) =>
    name.replace(/^Dr\.?\s+/i, '').split(/\s+/).map((part) => part[0] || '').join('').slice(0, 2).toUpperCase()
  const photoHtml = (doctor, alt) =>
    isImageUrl(doctor.photo)
      ? `<img src="${esc(doctor.photo)}" alt="${alt}">`
      : `<div class="doctor-photo-placeholder" aria-hidden="true">${esc(initials(doctor.name))}</div>`
  const stars = (rating) => {
    const full = Math.round(Number(rating) || 0)
    return '★'.repeat(full) + '☆'.repeat(5 - full)
  }

  // ----- states -----
  function showLoading() {
    root.setAttribute('aria-busy', 'true')
    root.innerHTML = `
      <p class="visually-hidden" role="status">Loading doctor profile…</p>
      <div class="profile-layout profile-skeleton" aria-hidden="true">
        <div class="profile-photo"><div class="skeleton-block photo"></div></div>
        <div class="profile-info">
          <span class="skeleton-block short"></span>
          <span class="skeleton-block title"></span>
          <span class="skeleton-block"></span>
          <span class="skeleton-block"></span>
          <span class="skeleton-block wide"></span>
          <span class="skeleton-block wide"></span>
        </div>
      </div>`
  }

  function showMessage({ eyebrow, heading, text, retry }) {
    root.setAttribute('aria-busy', 'false')
    root.innerHTML = `
      <div class="profile-missing" role="${retry ? 'alert' : 'status'}">
        <p class="eyebrow">${eyebrow}</p>
        <h1>${heading}</h1>
        <p>${text}</p>
        <div class="profile-actions">
          ${retry ? '<button class="button button-dark" type="button" id="profileRetry">Try again <span>↻</span></button>' : ''}
          <a class="button ${retry ? 'button-outline' : 'button-dark'}" href="doctors.html">See all doctors <span>↗</span></a>
        </div>
      </div>`
    if (retry) root.querySelector('#profileRetry').addEventListener('click', load)
  }

  const showNotFound = () => {
    document.title = 'Doctor not found — Haven Care'
    showMessage({
      eyebrow: 'Doctor not found',
      heading: 'We couldn’t find that profile.',
      text: 'The link may be incorrect, or this doctor is no longer with Haven Care. You can browse all of our doctors instead.',
    })
  }

  const showError = (err) => {
    document.title = 'Doctor profile — Haven Care'
    showMessage({
      eyebrow: 'Something went wrong',
      heading: 'We couldn’t load this profile.',
      text: err instanceof TypeError
        ? 'We couldn’t reach the server. Check your connection and try again.'
        : `The server returned an error (${esc(err.message)}). Please try again.`,
      retry: true,
    })
  }

  // ----- profile -----
  function render(doctor) {
    document.title = `${doctor.name} — Haven Care`
    root.setAttribute('aria-busy', 'false')

    const rating = Number(doctor.rating) || 0
    const bookUrl = `appointment.html?doctor=${encodeURIComponent(doctor.name)}&specialty=${encodeURIComponent(doctor.specialty)}`
    const subtitle = [doctor.title, `${doctor.years} years experience`].filter(Boolean).join(' · ')
    const facts = [
      ['Clinic', doctor.clinic],
      ['Available', doctor.days],
      ['Languages', doctor.languages],
      ['Training', doctor.education],
    ].filter(([, value]) => value)
    const focus = Array.isArray(doctor.focus) ? doctor.focus.filter(Boolean) : []

    root.innerHTML = `
      <a class="back-link" href="doctors.html">← All doctors</a>
      <div class="profile-layout">
        <div class="profile-photo">${photoHtml(doctor, esc(doctor.name))}</div>
        <div class="profile-info">
          <p class="eyebrow">${esc(doctor.specialty)}</p>
          <h1>${esc(doctor.name)}</h1>
          <p class="profile-title">${esc(subtitle)}</p>
          <p class="profile-rating"><span class="stars" aria-hidden="true">${stars(rating)}</span> <b>${rating.toFixed(1)}</b> (${Number(doctor.reviews) || 0} patient reviews)</p>
          ${doctor.bio ? `<p class="profile-bio">${esc(doctor.bio)}</p>` : ''}

          ${focus.length ? `<h2>Areas of focus</h2><ul class="profile-chips">${focus.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}

          <dl class="profile-facts">
            ${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}
          </dl>

          <div class="profile-actions">
            <a class="button button-dark" href="${esc(bookUrl)}">Book with ${esc(doctor.name)} <span>↗</span></a>
            <a class="button button-outline" href="doctors.html">Back to doctors</a>
          </div>
        </div>
      </div>
      <div id="profileRelated"></div>`

    loadRelated(doctor)
  }

  // Other doctors in the same specialty. If this request fails the section is simply left out.
  async function loadRelated(doctor) {
    try {
      const doctors = await window.api.get(`/doctors?specialty=${encodeURIComponent(doctor.specialty)}`)
      const related = doctors.filter((d) => d._id !== doctor._id)
      const slot = root.querySelector('#profileRelated')
      if (!related.length || !slot) return
      slot.outerHTML = `
        <section class="profile-related">
          <p class="eyebrow">Also in ${esc(doctor.specialty)}</p>
          <div class="related-list">${related.map((d) => `
            <a href="doctor.html?id=${encodeURIComponent(d._id)}">${photoHtml(d, '')}<span><strong>${esc(d.name)}</strong><small>${esc([d.title, `${d.years} years`].filter(Boolean).join(' · '))}</small></span></a>`).join('')}
          </div>
        </section>`
    } catch {
      /* related doctors are optional */
    }
  }

  async function load() {
    if (!id) return showNotFound()
    showLoading()
    try {
      render(await window.api.get(`/doctors/${encodeURIComponent(id)}`))
    } catch (err) {
      // 400 = not a valid id, 404 = no doctor with that id
      if (err.status === 400 || err.status === 404) showNotFound()
      else showError(err)
    }
  }

  load()
})()
