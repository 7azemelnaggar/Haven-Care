;(() => {
  const todayLocal = () => {
    const d = new Date()
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10)
  }

  // Each validator returns "" when OK, or an error message. Empty values are left to the HTML "required" attribute.
  const rules = {
    name: (v) => {
      v = v.trim().replace(/\s+/g, ' ')
      if (!v) return ''
      return /^[\p{L}\p{M}]{2,}(?:[ '\-][\p{L}\p{M}]{2,})+$/u.test(v)
        ? ''
        : 'Please enter your full name (first and last name, letters only).'
    },
    email: (v) => {
      v = v.trim()
      if (!v) return ''
      return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v) && !v.includes('..')
        ? ''
        : 'Please enter a valid email address, e.g. name@example.com.'
    },
    phone: (v) => {
      v = v.replace(/[\s\-()]/g, '')
      if (!v) return ''
      return /^(?:\+20|0)1[0125]\d{8}$/.test(v)
        ? ''
        : 'Please enter a valid Egyptian mobile number, e.g. 01012345678.'
    },
    password: (v) => {
      if (!v) return ''
      return v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)
        ? ''
        : 'Password must be at least 8 characters and include a letter and a number.'
    },
    confirm: (v, form) => {
      if (!v) return ''
      return v === form.elements.password.value ? '' : 'Passwords do not match.'
    },
    date: (v) => {
      if (!v) return ''
      const today = todayLocal()
      const max = new Date()
      max.setFullYear(max.getFullYear() + 1)
      const maxStr = new Date(max.getTime() - max.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10)
      if (v < today) return 'Please choose today or a future date.'
      if (v > maxStr)
        return 'Appointments can only be booked up to one year ahead.'
      return ''
    },
    doctor: (v, form) => {
      const specialty = form.elements.specialty
        ? form.elements.specialty.value
        : ''
      const doctorSpecialty = {
        'Dr. Maya Patel': 'Primary care',
        'Dr. Daniel Brooks': 'Cardiology',
        'Dr. Elena Rivera': 'Family medicine',
        'Dr. Samir Chen': 'Primary care',
        'Dr. Amelia Stone': 'Cardiology',
        'Dr. Noah Williams': 'Family medicine',
      }
      if (!v || !specialty || specialty === 'Not sure yet') return ''
      return doctorSpecialty[v] === specialty
        ? ''
        : `${v} does not work in ${specialty}. Choose a matching doctor or "Any available doctor".`
    },
    note: (v) =>
      v.length > 300 ? 'Please keep your note under 300 characters.' : '',
  }

  const attach = (form, names) => {
    const fields = names.map((n) => form.elements[n]).filter(Boolean)
    const clear = () => fields.forEach((el) => el.setCustomValidity(''))
    form.addEventListener('input', clear)
    form.addEventListener('change', clear)
    form.addEventListener(
      'submit',
      (event) => {
        let bad = false
        fields.forEach((el) => {
          const msg = rules[el.name](el.value, form)
          el.setCustomValidity(msg)
          if (msg) bad = true
        })
        if (bad || !form.checkValidity()) {
          event.preventDefault()
          event.stopImmediatePropagation()
          form.reportValidity()
        }
      },
      true,
    )
  }

  const forms = {
    '#registerForm': ['name', 'email', 'phone', 'password', 'confirm'],
    '#portalForm': ['email'],
    '#forgotForm': ['email'],
    '#appointmentForm': ['name', 'email', 'phone', 'date', 'doctor', 'note'],
  }
  Object.entries(forms).forEach(([selector, names]) => {
    const form = document.querySelector(selector)
    if (form) attach(form, names)
  })
})()
