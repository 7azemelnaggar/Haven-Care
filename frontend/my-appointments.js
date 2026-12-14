(() => {
  const root = document.querySelector('#myAppointments');
  if (!root) return;
  const BOOKINGS_KEY = 'haven-appointments';
  const SESSION_KEY = 'haven-session';
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  const getSession = () => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY)); }
    catch { return null; }
  };
  const session = getSession();
  if (!session || !session.email) {
    root.innerHTML = `<section class="appointments-empty"><p class="eyebrow">Patient portal</p><h1>Sign in to view your appointments.</h1><p>Your bookings will appear here after you sign in.</p><a class="button button-dark" href="login.html">Sign in <span>↗</span></a></section>`;
    return;
  }
  const myEmail = session.email.toLowerCase();
  const isMine = (b) => (b.userEmail || '').toLowerCase() === myEmail || (!b.userEmail && (b.email || '').toLowerCase() === myEmail);
  const localToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  // A request whose date has passed (and was not cancelled) is shown as Completed.
  const statusOf = (b) => b.status === 'Cancelled' ? 'Cancelled' : (b.date && b.date < localToday() ? 'Completed' : (b.status || 'Pending'));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const prettyDate = (value) => {
    if (!value) return 'Date not set';
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  };
  const render = () => {
    const all = read(BOOKINGS_KEY, []);
    const mine = all.filter(isMine);
    const upcoming = mine.filter(b => statusOf(b) === 'Pending').length;
    const completed = mine.filter(b => statusOf(b) === 'Completed').length;
    root.innerHTML = `
      <header class="appointments-heading"><div><p class="eyebrow">Patient portal</p><h1>My <em>appointments.</em></h1><p>Welcome back, ${esc(session.name || 'there')}. Keep track of your visit requests here.</p></div><a class="button button-dark" href="appointment.html">Book an appointment <span>↗</span></a></header>
      <div class="appointment-stats"><article><strong>${mine.length}</strong><span>Total requests</span></article><article><strong>${upcoming}</strong><span>Upcoming</span></article><article><strong>${completed}</strong><span>Completed</span></article></div>
      <section class="appointments-list"><div class="appointments-list-heading"><div><p class="eyebrow">Your care schedule</p><h2>Booking history</h2></div></div>
      ${mine.length ? mine.slice().sort((a,b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)).map(b => `
        <article class="appointment-record"><div class="appointment-record-main"><div><span class="booking-reference">${esc(b.id || 'Booking')}</span><span class="booking-status ${statusOf(b).toLowerCase()}">${esc(statusOf(b))}</span></div><h3>${esc(b.doctor || 'Any available doctor')}</h3><p>${esc(b.specialty || 'General consultation')}</p></div><dl><div><dt>Date</dt><dd>${esc(prettyDate(b.date))}</dd></div><div><dt>Time</dt><dd>${esc(b.time || 'Not selected')}</dd></div><div><dt>Patient</dt><dd>${esc(b.name || session.name)}</dd></div></dl>
        ${statusOf(b) === 'Pending' ? `<button class="button button-outline cancel-booking" type="button" data-booking-id="${esc(b.id)}">Cancel request</button>` : ''}</article>`).join('') : `<div class="appointments-empty"><h3>No appointments yet.</h3><p>When you request a visit, its details and reference number will appear here.</p><a class="button button-dark" href="appointment.html">Book your first appointment <span>↗</span></a></div>`}
      </section>`;
  };
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-booking-id]');
    if (!button) return;
    const id = button.dataset.bookingId;
    if (!window.confirm('Cancel this appointment request?')) return;
    const bookings = read(BOOKINGS_KEY, []);
    const updated = bookings.map(b => b.id === id && isMine(b) ? {...b, status:'Cancelled', cancelledAt:new Date().toISOString()} : b);
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
    render();
  });
  render();
})();
