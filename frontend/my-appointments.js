;(() => {
  const root = document.querySelector('#myAppointments')
  if (!root) return
  const SESSION_KEY = 'haven-session'

  let session = null
  try {
    session = JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY))
  } catch {
    session = null
  }
  if (!session?.email) {
    root.innerHTML = `<section class="appointments-empty"><p class="eyebrow">Patient portal</p><h1>Sign in to view your appointments.</h1><p>Your bookings will appear here after you sign in.</p><a class="button button-dark" href="login.html">Sign in <span>↗</span></a></section>`
    return
  }
  const email = session.email.toLowerCase()
  let appointments = []

  const esc = window.api.esc
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10) }
  const statusOf = (a) => a.status === 'Cancelled' ? 'Cancelled' : a.date < today() ? 'Completed' : 'Pending'
  const prettyDate = (v) => new Date(`${v}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const card = (a) => {
    const status = statusOf(a)
    const photo = a.doctor?.photo ? `<img class="appointment-photo" src="${esc(a.doctor.photo)}" alt="">` : ''
    return `<article class="appointment-record"><div class="appointment-record-main">${photo}<div><span class="booking-reference">HC-${esc(a._id.slice(-6).toUpperCase())}</span><span class="booking-status ${status.toLowerCase()}">${status}</span></div><h3>${esc(a.doctor?.name || 'Doctor no longer listed')}</h3><p>${esc(a.specialty)}</p></div>
      <dl><div><dt>Date</dt><dd>${esc(prettyDate(a.date))}</dd></div><div><dt>Time</dt><dd>${esc(a.time)}</dd></div><div><dt>Patient</dt><dd>${esc(a.name)}</dd></div><div><dt>Clinic</dt><dd>${esc(a.doctor?.clinic || '—')}</dd></div></dl>
      ${status === 'Pending' ? `<button class="button button-outline cancel-booking" type="button" data-id="${esc(a._id)}">Cancel request</button>` : ''}</article>`
  }

  const render = () => {
    const count = (s) => appointments.filter((a) => statusOf(a) === s).length
    root.innerHTML = `
      <header class="appointments-heading"><div><p class="eyebrow">Patient portal</p><h1>My <em>appointments.</em></h1><p>Welcome back, ${esc(session.name || 'there')}. Keep track of your visit requests here.</p></div><a class="button button-dark" href="appointment.html">Book an appointment <span>↗</span></a></header>
      <div class="appointment-stats"><article><strong>${appointments.length}</strong><span>Total requests</span></article><article><strong>${count('Pending')}</strong><span>Upcoming</span></article><article><strong>${count('Completed')}</strong><span>Completed</span></article></div>
      <p class="appointments-error" role="alert" hidden></p>
      <section class="appointments-list"><div class="appointments-list-heading"><div><p class="eyebrow">Your care schedule</p><h2>Booking history</h2></div></div>
      ${appointments.length ? appointments.map(card).join('') : `<div class="appointments-empty"><h3>No appointments yet.</h3><p>When you request a visit, its details and reference number will appear here.</p><a class="button button-dark" href="appointment.html">Book your first appointment <span>↗</span></a></div>`}
      </section>`
  }

  const load = async () => {
    root.innerHTML = `<section class="appointments-empty" role="status"><p>Loading your appointments…</p></section>`
    try {
      appointments = (await window.api.get(`/appointments?email=${encodeURIComponent(email)}`)).data
      render()
    } catch (error) {
      root.innerHTML = `<section class="appointments-empty" role="alert"><h3>We couldn’t load your appointments.</h3><p>${esc(error.message)}</p><button class="button button-dark" type="button" data-retry>Try again</button></section>`
    }
  }

  root.addEventListener('click', async (event) => {
    if (event.target.closest('[data-retry]')) return load()
    const button = event.target.closest('[data-id]')
    if (!button || !window.confirm('Cancel this appointment request?')) return
    button.disabled = true
    button.textContent = 'Cancelling…'
    try {
      const updated = (await window.api.patch(`/appointments/${button.dataset.id}/cancel`, { email })).data
      appointments = appointments.map((a) => (a._id === updated._id ? updated : a))
      render()
    } catch (error) {
      button.disabled = false
      button.textContent = 'Cancel request'
      const box = root.querySelector('.appointments-error')
      box.textContent = error.message
      box.hidden = false
      box.scrollIntoView({ block: 'center' })
    }
  })

  load()
})()
