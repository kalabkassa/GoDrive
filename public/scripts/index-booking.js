document.addEventListener('DOMContentLoaded', () => {
  const storageKey = 'goDriveBooking';
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');

  const pickupInputs = Array.from(document.querySelectorAll('.pickupDate'));
  const returnInputs = Array.from(document.querySelectorAll('.returnDate'));
  const locationSelects = Array.from(document.querySelectorAll('.select-input'));
  const continueLinks = Array.from(document.querySelectorAll('.btn-continue'));

  const splitDatetime = (value) => {
    if (!value || !value.includes('T')) return { date: '', time: '' };
    const [date, rawTime] = value.split('T');
    return { date, time: (rawTime || '').slice(0, 5) };
  };

  if (saved.pickupDate && saved.pickupTime) {
    const dt = `${saved.pickupDate}T${saved.pickupTime}`;
    pickupInputs.forEach((el) => { el.value = dt; });
  }
  if (saved.returnDate && saved.returnTime) {
    const dt = `${saved.returnDate}T${saved.returnTime}`;
    returnInputs.forEach((el) => { el.value = dt; });
  }
  if (saved.location) {
    locationSelects.forEach((el) => { el.value = saved.location; });
  }

  function syncStorage() {
    const pickupVal = pickupInputs.find((el) => el.value)?.value || '';
    const returnVal = returnInputs.find((el) => el.value)?.value || '';
    const locationVal = locationSelects.find((el) => el.value)?.value || 'ADDIS ABABA';

    pickupInputs.forEach((el) => { el.value = pickupVal; });
    returnInputs.forEach((el) => { el.value = returnVal; });
    locationSelects.forEach((el) => { el.value = locationVal; });

    const pickup = splitDatetime(pickupVal);
    const ret = splitDatetime(returnVal);

    const current = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const next = {
      ...current,
      location: locationVal,
      pickupDate: pickup.date,
      pickupTime: pickup.time,
      returnDate: ret.date,
      returnTime: ret.time,
    };

    localStorage.setItem(storageKey, JSON.stringify(next));
    return next;
  }

  [...pickupInputs, ...returnInputs, ...locationSelects].forEach((el) => {
    el.addEventListener('change', syncStorage);
  });

  continueLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const state = syncStorage();

      if (!state.pickupDate || !state.pickupTime || !state.returnDate || !state.returnTime) {
        alert('Please pick both pickup and return dates and times before continuing.');
        pickupInputs.find((el) => !el.value)?.focus();
        return;
      }

      const start = new Date(`${state.pickupDate}T${state.pickupTime}`);
      const end = new Date(`${state.returnDate}T${state.returnTime}`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        alert('Return date and time must be after pickup date and time.');
        return;
      }

      window.location.href = '/vehicles';
    });
  });
});
