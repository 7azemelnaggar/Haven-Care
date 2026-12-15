;(() => {
  const form = document.querySelector('#appointmentForm')
  if (!form) return

  const BOOKINGS_KEY = 'haven-appointments'
  const SESSION_KEY = 'haven-session'
  const USERS_KEY = 'haven-users'
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  let doctors = [] // filled from the API by loadDoctors()

  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
      return fallback
    }
  }
  const getBookings = () => read(BOOKINGS_KEY, [])
  const getSession = () => {
    try {
      return JSON.parse(
        localStorage.getItem(SESSION_KEY) ||
          sessionStorage.getItem(SESSION_KEY),
      )
    } catch {
      return null
    }
  }
  const doctorByName = (name) => doctors.find((d) => d.name === name)

  const {
    specialty,
    doctor: doctorSelect,
    date,
    time,
    name,
    email,
    phone,
  } = form.elements

  // ---------- Doctor list follows the chosen specialty ----------
  const syncDoctorOptions = () => {
    const spec = specialty.value
    ;[...doctorSelect.options].forEach((option) => {
      const d = doctorByName(option.value)
      option.disabled = Boolean(
        d && spec && spec !== 'Not sure yet' && d.specialty !== spec,
      )
    })
    if (
      doctorSelect.selectedOptions[0] &&
      doctorSelect.selectedOptions[0].disabled
    )
      doctorSelect.value = ''
  }
  specialty.addEventListener('change', syncDoctorOptions)
  doctorSelect.addEventListener('change', () => {
    const d = doctorByName(doctorSelect.value)
    if (d && (!specialty.value || specialty.value === 'Not sure yet')) {
      specialty.value = d.specialty
      syncDoctorOptions()
    }
  })

  // ---------- Pre-fill from the link (?doctor=...&specialty=...) ----------
  const setSelect = (select, value) => {
    if (!value) return
    const option = [...select.options].find((o) => o.value === value)
    if (option && !option.disabled) select.value = option.value
  }
  const params = new URLSearchParams(location.search)
  setSelect(specialty, params.get('specialty'))

  const applyDoctorFromLink = () => {
    syncDoctorOptions()
    setSelect(doctorSelect, params.get('doctor'))
    const chosen = doctorByName(doctorSelect.value)
    if (chosen && !specialty.value) {
      specialty.value = chosen.specialty
      syncDoctorOptions()
    }
  }

  // ---------- Doctor list from the API ----------
  const doctorNote = document.querySelector('#doctorListNote')
  const setNote = (text) => {
    if (!doctorNote) return
    doctorNote.textContent = text
    doctorNote.hidden = !text
  }

  async function loadDoctors() {
    doctorSelect.disabled = true
    setNote('Loading doctors…')
    try {
      doctors = await window.api.get('/doctors')
      doctorSelect.querySelectorAll('option:not([value=""])').forEach((o) => o.remove())
      doctors.forEach((d) => {
        const option = new Option(d.name, d.name)
        option.dataset.specialty = d.specialty
        doctorSelect.add(option)
      })
      setNote('')
    } catch {
      doctors = []
      setNote('We couldn’t load the doctor list. You can still book with “Any available doctor”.')
    } finally {
      doctorSelect.disabled = false
      applyDoctorFromLink()
    }
  }
  loadDoctors()

  // ---------- Pre-fill contact details for a signed-in patient ----------
  const session = getSession()
  if (session) {
    const account = read(USERS_KEY, []).find((u) => u.email === session.email)
    if (!name.value) name.value = session.name || ''
    if (!email.value) email.value = session.email || ''
    if (!phone.value && account) phone.value = account.phone || ''
  }

  // ---------- Availability checks (run before the success screen) ----------
  const clearAvailability = () => {
    date.setCustomValidity('')
    time.setCustomValidity('')
  }
  form.addEventListener('input', clearAvailability)
  form.addEventListener('change', clearAvailability)
  form.addEventListener(
    'submit',
    (event) => {
      const d = doctorByName(doctorSelect.value)
      let dateMsg = ''
      let timeMsg = ''
      if (d && date.value) {
        const day = DAYS[new Date(`${date.value}T00:00:00`).getDay()]
        if (d.days && !d.days.includes(day)) // doctors added without working days accept any day
          dateMsg = `${d.name} is available ${d.days}. Please choose one of those days.`
        else if (
          getBookings().some(
            (b) =>
              b.status !== 'Cancelled' &&
              b.doctor === d.name &&
              b.date === date.value &&
              b.time === time.value,
          )
        ) {
          timeMsg =
            'That time has already been requested. Please choose another time or day.'
        }
      }
      date.setCustomValidity(dateMsg)
      time.setCustomValidity(timeMsg)
      if (dateMsg || timeMsg) {
        event.preventDefault()
        event.stopImmediatePropagation()
        form.reportValidity()
      }
    },
    true,
  )

  // ---------- Save the booking and show a summary ----------
  form.addEventListener('submit', () => {
    if (!form.checkValidity()) return
    const reference = `HC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    const booking = {
      id: reference,
      createdAt: new Date().toISOString(),
      specialty: specialty.value,
      doctor: doctorSelect.value,
      date: date.value,
      time: time.value,
      name: name.value.trim().replace(/\s+/g, ' '),
      phone: phone.value.replace(/[\s\-()]/g, ''),
      email: email.value.trim().toLowerCase(),
      note: form.elements.note.value.trim(),
      userEmail: session ? session.email : null,
      status: 'Pending',
    }
    try {
      localStorage.setItem(
        BOOKINGS_KEY,
        JSON.stringify([...getBookings(), booking]),
      )
    } catch {
      /* storage unavailable: the summary is still shown */
    }

    const success = document.querySelector('.form-success')
    if (!success) return
    let list = success.querySelector('.booking-summary')
    if (!list) {
      list = document.createElement('dl')
      list.className = 'booking-summary'
      success.querySelector('p:not(.eyebrow)').after(list)
    }
    list.replaceChildren()
    const prettyDate = new Date(`${booking.date}T00:00:00`).toLocaleDateString(
      'en-GB',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      },
    )
    ;[
      ['Reference', booking.id],
      ['Doctor', booking.doctor || 'Any available doctor'],
      ['Specialty', booking.specialty],
      ['Date', prettyDate],
      ['Time', booking.time],
    ].forEach(([label, value]) => {
      const row = document.createElement('div')
      const dt = document.createElement('dt')
      const dd = document.createElement('dd')
      dt.textContent = label
      dd.textContent = value
      row.append(dt, dd)
      list.append(row)
    })
  })
})()
