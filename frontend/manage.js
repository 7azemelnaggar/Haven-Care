// Manage page: list, add, edit and delete doctors through the API (same idea as Lab 10).
// One form does two jobs: editingId === null -> POST (add), editingId = an _id -> PUT (edit).
(() => {
  const form = document.querySelector('#doctorForm');
  if (!form) return;

  const rows = document.querySelector('#doctorRows');
  const count = document.querySelector('#doctorCount');
  const message = document.querySelector('#manageMessage');
  const formTitle = document.querySelector('#formTitle');
  const formMode = document.querySelector('#formMode');
  const saveBtn = document.querySelector('#saveBtn');
  const cancelEditBtn = document.querySelector('#cancelEditBtn');
  const reloadBtn = document.querySelector('#reloadBtn');

  let loadedDoctors = [];
  let editingId = null; // null = we are ADDING. A value = we are EDITING that doctor.

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  // ----- messages -----
  const errorText = (err) => (err instanceof TypeError
    ? 'Could not reach the server. Make sure it is running (npm run dev in the backend folder).'
    : err.message);

  let hideTimer;
  function showMessage(text, type) {
    clearTimeout(hideTimer);
    message.textContent = text;
    message.className = `manage-message is-${type}`;
    message.setAttribute('role', type === 'error' ? 'alert' : 'status');
    message.hidden = false;
    if (type === 'success') hideTimer = setTimeout(() => { message.hidden = true; }, 4000);
  }

  // ----- table -----
  function renderTable() {
    count.textContent = `(${loadedDoctors.length})`;
    if (!loadedDoctors.length) {
      rows.innerHTML = '<tr><td colspan="6" class="manage-empty">No doctors yet. Add the first one with the form.</td></tr>';
      return;
    }
    rows.innerHTML = loadedDoctors.map((d) => `
      <tr${d._id === editingId ? ' class="is-editing"' : ''}>
        <td><div class="manage-doctor">${d.photo ? `<img src="${esc(d.photo)}" alt="" width="40" height="40" loading="lazy">` : `<span class="manage-avatar" aria-hidden="true">${esc((d.name || '?').replace(/^Dr\.?\s*/i, '')[0] || '?')}</span>`}<div><strong>${esc(d.name)}</strong><small>${esc(d.title)}</small></div></div></td>
        <td>${esc(d.specialty)}</td>
        <td>${esc(d.clinic)}</td>
        <td>${esc(d.years)}</td>
        <td>${Number(d.rating || 0).toFixed(1)} <small>(${esc(d.reviews || 0)})</small></td>
        <td class="manage-actions">
          <a class="manage-link" href="doctor.html?id=${esc(d._id)}">View</a>
          <button type="button" class="manage-btn" data-edit-id="${esc(d._id)}">Edit</button>
          <button type="button" class="manage-btn manage-btn-danger" data-delete-id="${esc(d._id)}">Delete</button>
        </td>
      </tr>`).join('');
  }

  async function loadDoctors() {
    try {
      loadedDoctors = await api.get('/doctors');
      renderTable();
    } catch (err) {
      rows.innerHTML = '<tr><td colspan="6" class="manage-empty">Could not load doctors.</td></tr>';
      count.textContent = '';
      showMessage(errorText(err), 'error');
    }
  }

  // ----- form -----
  function readForm() {
    const value = (name) => form.elements[name].value.trim();
    const number = (name) => (value(name) === '' ? 0 : Number(value(name)));
    return {
      name: value('name'),
      specialty: value('specialty'),
      title: value('title'),
      years: value('years') === '' ? undefined : Number(value('years')),
      rating: number('rating'),
      reviews: number('reviews'),
      clinic: value('clinic'),
      days: value('days'),
      languages: value('languages'),
      photo: value('photo'),
      education: value('education'),
      bio: value('bio'),
      focus: value('focus').split(',').map((item) => item.trim()).filter(Boolean),
    };
  }

  function startEditing(doctor) {
    editingId = doctor._id;
    for (const field of ['name', 'specialty', 'title', 'years', 'rating', 'reviews', 'clinic', 'days', 'languages', 'photo', 'education', 'bio']) {
      form.elements[field].value = doctor[field] ?? '';
    }
    form.elements.focus.value = (doctor.focus || []).join(', ');
    formMode.textContent = 'Editing';
    formTitle.textContent = `Edit ${doctor.name}`;
    saveBtn.textContent = 'Save changes';
    cancelEditBtn.hidden = false;
    renderTable();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.name.focus({ preventScroll: true });
  }

  function stopEditing() {
    editingId = null;
    form.reset();
    formMode.textContent = 'New doctor';
    formTitle.textContent = 'Add a doctor';
    saveBtn.textContent = 'Add doctor';
    cancelEditBtn.hidden = true;
    renderTable();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = readForm();
    saveBtn.disabled = true;
    try {
      // Same request either way: only the URL and the method change when we edit.
      if (editingId) {
        const updated = await api.put(`/doctors/${editingId}`, data);
        showMessage(`${updated.name} was updated.`, 'success');
      } else {
        const created = await api.post('/doctors', data);
        showMessage(`${created.name} was added.`, 'success');
      }
      stopEditing();
      await loadDoctors();
    } catch (err) {
      showMessage(errorText(err), 'error');
      // The doctor we were editing was deleted somewhere else: go back to "add" mode.
      if (err.status === 404) { stopEditing(); await loadDoctors(); }
    } finally {
      saveBtn.disabled = false;
    }
  });

  cancelEditBtn.addEventListener('click', () => { stopEditing(); message.hidden = true; });
  reloadBtn.addEventListener('click', loadDoctors);

  // ----- Edit / Delete buttons (event delegation on the table) -----
  rows.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('[data-edit-id]');
    if (editBtn) {
      const doctor = loadedDoctors.find((d) => d._id === editBtn.dataset.editId);
      if (doctor) startEditing(doctor);
      return;
    }

    const deleteBtn = event.target.closest('[data-delete-id]');
    if (!deleteBtn) return;
    const id = deleteBtn.dataset.deleteId;
    const doctor = loadedDoctors.find((d) => d._id === id);
    if (!window.confirm(`Delete ${doctor ? doctor.name : 'this doctor'}? This cannot be undone.`)) return;

    deleteBtn.disabled = true;
    try {
      const result = await api.del(`/doctors/${id}`);
      if (editingId === id) stopEditing();
      showMessage(`${result.doctor ? result.doctor.name : 'The doctor'} was deleted.`, 'success');
    } catch (err) {
      showMessage(errorText(err), 'error');
    }
    await loadDoctors();
  });

  loadDoctors();
})();
