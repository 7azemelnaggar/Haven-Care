;(() => {
  const form = document.querySelector('#appointmentForm')
  if (!form) return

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
      setNote('We couldn’t load the doctor list. Please refresh the page to try again.')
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

  // ---------- Working-day check (runs before sending; the server checks taken slots) ----------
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
      if (d && date.value) {
        const day = DAYS[new Date(`${date.value}T00:00:00`).getDay()]
        if (d.days && !d.days.includes(day)) // doctors added without working days accept any day
          dateMsg = `${d.name} is available ${d.days}. Please choose one of those days.`
      }
      date.setCustomValidity(dateMsg)
      if (dateMsg) {
        event.preventDefault()
        event.stopImmediatePropagation()
        form.reportValidity()
      }
    },
    true,
  )

  // ---------- Send the booking to the API and show a summary ----------
  const submitButton = form.querySelector('.form-submit')
  const errorBox = form.querySelector('.form-error')
  const showError = (text) => {
    if (!errorBox) return window.alert(text)
    errorBox.textContent = text
    errorBox.hidden = !text
  }
  form.addEventListener('input', () => showError(''))

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!form.checkValidity()) return
    const chosen = doctorByName(doctorSelect.value)
    if (!chosen) return showError('Please choose a doctor from the list.')

    showError('')
    submitButton.disabled = true
    try {
      const { data: booking } = await window.api.post('/appointments', {
        doctorId: chosen._id,
        specialty: specialty.value,
        date: date.value,
        time: time.value,
        name: name.value,
        phone: phone.value,
        email: email.value,
        note: form.elements.note.value,
        userEmail: session ? session.email : '', // empty: the server uses the contact email
      })
      showSuccess(booking)
    } catch (error) {
      if (error.status === 409) {
        // Slot already taken: point at the time field like the other checks do.
        time.setCustomValidity(error.message)
        form.reportValidity()
      } else {
        showError(error.message)
      }
    } finally {
      submitButton.disabled = false
    }
  })

  function showSuccess(booking) {
    const success = document.querySelector('.form-success')
    form.hidden = true
    if (!success) return
    success.hidden = false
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
      ['Reference', `HC-${booking._id.slice(-6).toUpperCase()}`], // same reference My Appointments shows
      ['Doctor', booking.doctor?.name || doctorSelect.value],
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
    if (session && !success.querySelector('.my-appointments-link')) {
      const link = document.createElement('a')
      link.className = 'text-link my-appointments-link'
      link.href = 'my-appointments.html'
      link.textContent = 'View my appointments →'
      success.append(link)
    }
  }
})()
