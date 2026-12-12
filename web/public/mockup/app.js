function showPage(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  history.replaceState(null, '', `#${id}`);
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-go]');
  if (trigger) showPage(trigger.dataset.go);
});

document.querySelectorAll('.mock-form').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.reportValidity()) showPage(form.dataset.destination);
  });
});
