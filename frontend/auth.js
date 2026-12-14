;(() => {
  const USERS_KEY = 'haven-users'
  const SESSION_KEY = 'haven-session'

  const getUsers = () => {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || []
    } catch {
      return []
    }
  }
  const saveUsers = (users) =>
    localStorage.setItem(USERS_KEY, JSON.stringify(users))

  // Passwords are never stored as plain text: SHA-256 hash (front-end demo only).
  const hash = async (text) => {
    if (!window.crypto || !crypto.subtle)
      return btoa(unescape(encodeURIComponent(text)))
    const buf = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(text),
    )
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }

  const showMessage = (form, text, ok) => {
    const box = form.querySelector('.portal-message')
    box.textContent = text
    box.hidden = false
    box.classList.toggle('is-error', !ok)
    box.classList.toggle('is-success', ok)
  }

  // Field validation (name, email, phone, password rules) is done in validation.js before these handlers run.

  // ---------- Register ----------
  const registerForm = document.querySelector('#registerForm')
  if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault()
      const data = new FormData(registerForm)
      const name = data.get('name').trim().replace(/\s+/g, ' ')
      const email = data.get('email').trim().toLowerCase()
      const phone = data.get('phone').replace(/[\s\-()]/g, '')
      const users = getUsers()
      if (users.some((u) => u.email === email)) {
        return showMessage(
          registerForm,
          'An account with this email already exists. Try signing in.',
          false,
        )
      }
      users.push({
        name,
        email,
        phone,
        password: await hash(data.get('password')),
      })
      saveUsers(users)
      showMessage(
        registerForm,
        'Account created! Redirecting you to sign in…',
        true,
      )
      setTimeout(() => {
        location.href = 'login.html'
      }, 1200)
    })
  }

  // ---------- Login ----------
  const loginForm = document.querySelector('#portalForm')
  if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault()
      const data = new FormData(loginForm)
      const email = data.get('email').trim().toLowerCase()
      const user = getUsers().find((u) => u.email === email)
      if (!user || user.password !== (await hash(data.get('password')))) {
        return showMessage(loginForm, 'Incorrect email or password.', false)
      }
      const session = JSON.stringify({ name: user.name, email: user.email })
      ;(data.get('remember') ? localStorage : sessionStorage).setItem(
        SESSION_KEY,
        session,
      )
      showMessage(
        loginForm,
        `Welcome back, ${user.name.split(' ')[0]}! Taking you home…`,
        true,
      )
      setTimeout(() => {
        location.href = 'index.html'
      }, 1000)
    })
  }

  // ---------- Forgot password ----------
  const forgotForm = document.querySelector('#forgotForm')
  if (forgotForm) {
    forgotForm.addEventListener('submit', (event) => {
      event.preventDefault()
      const email = new FormData(forgotForm).get('email').trim().toLowerCase()
      // Same answer whether or not the account exists, so this form cannot be used to find registered emails.
      showMessage(
        forgotForm,
        `If an account exists for ${email}, reset instructions are on their way. (Demo site: no email is actually sent.)`,
        true,
      )
      forgotForm.reset()
    })
  }
})()
