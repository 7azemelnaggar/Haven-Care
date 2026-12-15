// Doctors list: loads doctors from the API. The search box and specialty buttons are sent to the
// server as ?q= and ?specialty= filters, and the page shows loading, empty and error states.
;(() => {
  const grid = document.querySelector('#doctorGrid')
  if (!grid) return

  const { esc } = window.api
  const search = document.querySelector('#doctorSearch')
  const filters = document.querySelectorAll('.filter-button')
  const status = document.querySelector('#doctorStatus')
  const emptyState = document.querySelector('#doctorEmpty')
  const errorState = document.querySelector('#doctorError')
  const errorText = document.querySelector('#doctorErrorText')
  const retryBtn = document.querySelector('#doctorRetry')
  const clearBtn = document.querySelector('#doctorClear')

  // Short names used by the landing page links (doctors.html?specialty=heart)
  const SPECIALTY_ALIASES = { primary: 'Primary care', heart: 'Cardiology', family: 'Family medicine' }
  const SKELETON_COUNT = 6
  const SEARCH_DELAY = 300 // ms to wait after typing before asking the server

  // ----- state, read from the URL so filtered links can be shared -----
  const params = new URLSearchParams(location.search)
  const requested = params.get('specialty') || ''
  let activeSpecialty = SPECIALTY_ALIASES[requested.toLowerCase()] || requested || 'all'
  if (![...filters].some((b) => b.dataset.filter === activeSpecialty)) activeSpecialty = 'all'
  if (search) search.value = params.get('q') || ''

  let requestId = 0 // only the newest request may update the page
  let searchTimer

  // ----- rendering -----
  const initials = (name) =>
    name.replace(/^Dr\.?\s+/i, '').split(/\s+/).map((part) => part[0] || '').join('').slice(0, 2).toUpperCase()

  const isImageUrl = (url) => /^https?:\/\//i.test(url || '')

  const photoHtml = (doctor) =>
    isImageUrl(doctor.photo)
      ? `<img src="${esc(doctor.photo)}" alt="${esc(doctor.name)}" loading="lazy">`
      : `<div class="doctor-photo-placeholder" aria-hidden="true">${esc(initials(doctor.name))}</div>`

  const stars = (rating) => {
    const full = Math.round(Number(rating) || 0)
    return '★'.repeat(full) + '☆'.repeat(5 - full)
  }

  const cardHtml = (doctor) => {
    const subtitle = [doctor.title, `${doctor.years} years experience`].filter(Boolean).join(' · ')
    const rating = Number(doctor.rating) || 0
    return `
      <article class="doctor-card">
        ${photoHtml(doctor)}
        <div class="doctor-card-body">
          <p class="eyebrow">${esc(doctor.specialty)}</p>
          <h3>${esc(doctor.name)}</h3>
          <p>${esc(subtitle)}</p>
          <div class="doctor-meta">
            <span><span aria-hidden="true">${stars(rating)}</span> <b>${rating.toFixed(1)}</b> (${Number(doctor.reviews) || 0})</span>
            <a href="doctor.html?id=${encodeURIComponent(doctor._id)}" aria-label="View profile of ${esc(doctor.name)}">View profile ↗</a>
          </div>
        </div>
      </article>`
  }

  const skeletonHtml = () =>
    Array.from({ length: SKELETON_COUNT }, () => `
      <article class="doctor-card is-skeleton" aria-hidden="true">
        <div class="skeleton-photo"></div>
        <div class="doctor-card-body">
          <span class="skeleton-line short"></span>
          <span class="skeleton-line title"></span>
          <span class="skeleton-line"></span>
          <span class="skeleton-line meta"></span>
        </div>
      </article>`).join('')

  // Only one of: cards, empty message, error message
  function showState(state, { doctors = [], message = '' } = {}) {
    grid.setAttribute('aria-busy', String(state === 'loading'))
    emptyState.hidden = state !== 'empty'
    errorState.hidden = state !== 'error'

    if (state === 'loading') {
      grid.innerHTML = skeletonHtml()
      status.textContent = 'Loading doctors…'
    } else if (state === 'results') {
      grid.innerHTML = doctors.map(cardHtml).join('')
      status.textContent = `${doctors.length} ${doctors.length === 1 ? 'doctor' : 'doctors'} found`
    } else {
      grid.innerHTML = ''
      status.textContent = state === 'empty' ? 'No doctors found' : 'Doctors could not be loaded'
      if (state === 'error') errorText.textContent = message
    }
  }

  // ----- data -----
  function currentQuery() {
    const query = new URLSearchParams()
    const q = search ? search.value.trim() : ''
    if (activeSpecialty !== 'all') query.set('specialty', activeSpecialty)
    if (q) query.set('q', q)
    return query
  }

  async function loadDoctors() {
    const id = ++requestId
    const query = currentQuery()
    history.replaceState(null, '', `${location.pathname}${query.toString() ? `?${query}` : ''}${location.hash}`)

    showState('loading')
    try {
      const doctors = await window.api.get(`/doctors${query.toString() ? `?${query}` : ''}`)
      if (id !== requestId) return // a newer search started meanwhile
      showState(doctors.length ? 'results' : 'empty', { doctors })
    } catch (err) {
      if (id !== requestId) return
      const message = err instanceof TypeError
        ? 'We couldn’t reach the server. Check your connection and try again.'
        : `Something went wrong while loading doctors (${err.message}).`
      showState('error', { message })
    }
  }

  // ----- events -----
  const selectFilter = (value) => {
    activeSpecialty = value
    filters.forEach((button) => {
      const selected = button.dataset.filter === value
      button.classList.toggle('selected', selected)
      button.setAttribute('aria-pressed', String(selected))
    })
  }

  filters.forEach((button) =>
    button.addEventListener('click', () => {
      if (button.dataset.filter === activeSpecialty) return
      selectFilter(button.dataset.filter)
      clearTimeout(searchTimer)
      loadDoctors()
    }),
  )

  if (search) {
    search.addEventListener('input', () => {
      clearTimeout(searchTimer)
      searchTimer = setTimeout(loadDoctors, SEARCH_DELAY)
    })
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        clearTimeout(searchTimer)
        loadDoctors()
      }
    })
  }

  retryBtn.addEventListener('click', loadDoctors)
  clearBtn.addEventListener('click', () => {
    if (search) search.value = ''
    selectFilter('all')
    loadDoctors()
  })

  selectFilter(activeSpecialty)
  loadDoctors()
})()
