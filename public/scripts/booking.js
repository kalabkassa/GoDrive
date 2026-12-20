document.addEventListener('DOMContentLoaded', () => {
  const FLEET = window.GO_DRIVE_FLEET || {
    economy: {
      category: '01 • Compact & Economy',
      name: 'Toyota Yaris',
      image: '/image/yaris.png',
      dailyRate: 2800,
      seats: '4 Seats',
      transmission: 'Automatic',
      driverMode: 'Self-Driven or Chauffeur Available',
      features: ['City Commuter', 'Air Conditioning', 'Bluetooth', 'Fuel Efficient'],
    },
    suv: {
      category: '02 • Mid-Size & Executive SUV',
      name: 'Executive SUV',
      image: '/image/hero3.png',
      dailyRate: 6500,
      seats: '5–7 Seats',
      transmission: 'AWD / Automatic',
      driverMode: 'Chauffeur Recommended',
      features: ['Spacious Cabin', 'Navigation', 'Climate Control', 'Diplomatic Ready'],
    },
    offroad: {
      category: '03 • 4x4 Off-Road & Pickups',
      name: '4x4 Field Cruiser',
      image: '/image/hero2.png',
      dailyRate: 7800,
      seats: '5 Seats',
      transmission: '4WD Manual / Auto',
      driverMode: 'Cross-Country & NGO Approved',
      features: ['High Clearance', 'All-Terrain Tires', 'Cargo Bed', '24/7 Roadside'],
    },
    vans: {
      category: '04 • Vans & Minibuses',
      name: 'Group Shuttle Van',
      image: '/image/hero1.png',
      dailyRate: 8500,
      seats: '12–15 Seats',
      transmission: 'Manual / Automatic',
      driverMode: 'Chauffeur Included Option',
      features: ['Event Logistics', 'Luggage Bay', 'AC Rows', 'Group Transfers'],
    },
    luxury: {
      category: '05 • Luxury & Comfort',
      name: 'VIP Flagship Sedan / SUV',
      image: '/image/hero3.png',
      dailyRate: 12000,
      seats: '4–5 Seats',
      transmission: 'Automatic',
      driverMode: 'Executive Chauffeur Available',
      features: ['VIP Delegations', 'Leather Interior', 'Priority Dispatch', 'Privacy Glass'],
    },
    ev: {
      category: '06 • EV & Hybrid',
      name: 'Zero-Emission Electric SUV',
      image: '/image/hero1.png',
      dailyRate: 4200,
      seats: '5 Seats',
      transmission: 'EV Single-Speed',
      driverMode: 'Self-Driven or Chauffeur',
      features: ['100% Electric', 'Zero Emissions', 'Smart Cabin', 'Fast Charge Ready'],
    },
  };

  const storageKey = 'goDriveBooking';
  const params = new URLSearchParams(window.location.search);

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  } catch (_) {
    saved = {};
  }

  const normalizeDate = (val) => {
    if (!val) return '';
    return val.includes('T') ? val.split('T')[0] : val.slice(0, 10);
  };
  const normalizeTime = (val) => {
    if (!val) return '';
    return val.includes('T') ? val.split('T')[1].slice(0, 5) : val.slice(0, 5);
  };

  const state = {
    location: saved.location || 'ADDIS ABABA',
    pickupDate: normalizeDate(saved.pickupDate || saved.pickup),
    pickupTime: normalizeTime(saved.pickupTime || saved.pickup),
    returnDate: normalizeDate(saved.returnDate || saved.return),
    returnTime: normalizeTime(saved.returnTime || saved.return),
  };

  let activeVehicleKey = params.get('vehicle') || saved.vehicle || 'economy';
  if (!FLEET[activeVehicleKey]) activeVehicleKey = 'economy';

  const switcher = document.getElementById('vehicleSwitcher');
  const serviceSelect = document.getElementById('serviceType');
  const form = document.getElementById('bookingCustomerForm');
  const submitBtn = document.getElementById('nextPage');
  const pickupInput = document.getElementById('pickupInput');
  const returnInput = document.getElementById('returnInput');

  // Pre-fill inline pickers if already saved in localStorage
  if (pickupInput && state.pickupDate && state.pickupTime) {
    pickupInput.value = `${state.pickupDate}T${state.pickupTime}`;
  }
  if (returnInput && state.returnDate && state.returnTime) {
    returnInput.value = `${state.returnDate}T${state.returnTime}`;
  }

  const formatTime12h = (timeStr) => {
    if (!timeStr) return 'Select time';
    const [h, m] = timeStr.split(':').map(Number);
    if (Number.isNaN(h)) return timeStr;
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${String(m || 0).padStart(2, '0')} ${period}`;
  };

  const formatBirr = (amount) => `Br. ${Math.round(amount).toLocaleString('en-US')}`;

  function parseLocalDateTime(dateStr, timeStr) {
    if (!dateStr || !timeStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
    return new Date(y, m - 1, d, hh, mm, 0, 0);
  }

  function hasCompleteSchedule() {
    return Boolean(state.pickupDate && state.pickupTime && state.returnDate && state.returnTime);
  }

  function calculateDays() {
    const start = parseLocalDateTime(state.pickupDate, state.pickupTime);
    const end = parseLocalDateTime(state.returnDate, state.returnTime);
    if (!start || !end) return 1;
    const diffMs = end.getTime() - start.getTime();
    if (diffMs <= 0) return 1;
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }

  function setStatusMessage(message, isError = false) {
    let box = document.getElementById('bookingStatusMsg');
    if (!box && form) {
      box = document.createElement('p');
      box.id = 'bookingStatusMsg';
      box.style.margin = '6px 0 0';
      box.style.fontSize = '0.9rem';
      box.style.fontWeight = '600';
      form.appendChild(box);
    }
    if (!box) return;
    box.textContent = message;
    box.style.color = isError ? '#B91C1C' : '#0F766E';
  }

  function render() {
    const car = FLEET[activeVehicleKey];
    const days = calculateDays();

    const selectedOpt = serviceSelect?.selectedOptions?.[0];
    const addonKey = serviceSelect?.value || 'self-drive';
    const addonRate = Number(selectedOpt?.dataset.addon || 0);
    const addonTotal = addonKey === 'airport' ? addonRate : addonRate * days;

    const rentalSubtotal = car.dailyRate * days;
    const taxFees = (rentalSubtotal + addonTotal) * 0.15;
    const total = rentalSubtotal + addonTotal + taxFees;

    document.getElementById('vehicleCategory').textContent = car.category;
    document.getElementById('vehicleName').textContent = car.name;
    document.getElementById('vehicleImage').src = car.image;
    document.getElementById('vehicleImage').alt = car.name;
    document.getElementById('vehiclePrice').textContent = formatBirr(car.dailyRate);
    document.getElementById('vehicleSeats').textContent = car.seats;
    document.getElementById('vehicleTransmission').textContent = car.transmission;
    document.getElementById('driverMode').textContent = car.driverMode;

    const featuresEl = document.getElementById('vehicleFeatures');
    if (featuresEl) {
      featuresEl.innerHTML = car.features.map((f) => `<p class="vehicle__feature">${f}</p>`).join('');
    }

    const locName = document.getElementById('locationName');
    const locAddr = document.getElementById('locationAddress');
    if (locName) {
      locName.textContent =
        state.location === 'CROSS COUNTRY' ? 'Cross-Country / Regional Dispatch' : 'GO Drive Head Office';
    }
    if (locAddr) {
      locAddr.textContent =
        state.location === 'CROSS COUNTRY'
          ? 'Regional pickup & drop-off coordinated from Addis Ababa'
          : 'Hayahulet Wuhalimat, NB Building, 7th Floor, Addis Ababa';
    }

    document.getElementById('rentalDaysLabel').textContent = `Car Rental (${days} ${days === 1 ? 'day' : 'days'})`;
    document.getElementById('rentalSubtotal').textContent = formatBirr(rentalSubtotal);
    document.getElementById('serviceAddonValue').textContent = formatBirr(addonTotal);
    document.getElementById('taxFees').textContent = formatBirr(taxFees);
    document.getElementById('bookingTotal').textContent = formatBirr(total);

    if (switcher) switcher.value = activeVehicleKey;

    if (hasCompleteSchedule()) {
      const start = parseLocalDateTime(state.pickupDate, state.pickupTime);
      const end = parseLocalDateTime(state.returnDate, state.returnTime);
      if (start && end && end <= start) {
        setStatusMessage('Return date & time must be after pickup date & time.', true);
      } else {
        setStatusMessage('');
      }
    } else {
      setStatusMessage('');
    }

    localStorage.setItem(storageKey, JSON.stringify({ ...saved, ...state, vehicle: activeVehicleKey, days }));
  }

  function handleScheduleChange() {
    if (pickupInput?.value && pickupInput.value.includes('T')) {
      const [d, t] = pickupInput.value.split('T');
      state.pickupDate = d;
      state.pickupTime = (t || '').slice(0, 5);
    } else {
      state.pickupDate = '';
      state.pickupTime = '';
    }

    if (returnInput?.value && returnInput.value.includes('T')) {
      const [d, t] = returnInput.value.split('T');
      state.returnDate = d;
      state.returnTime = (t || '').slice(0, 5);
    } else {
      state.returnDate = '';
      state.returnTime = '';
    }

    render();
  }

  pickupInput?.addEventListener('change', handleScheduleChange);
  returnInput?.addEventListener('change', handleScheduleChange);

  switcher?.addEventListener('change', (e) => {
    activeVehicleKey = e.target.value;
    const url = new URL(window.location.href);
    url.searchParams.set('vehicle', activeVehicleKey);
    window.history.replaceState({}, '', url);
    render();
  });

  serviceSelect?.addEventListener('change', render);

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!hasCompleteSchedule()) {
      setStatusMessage('Please select both pickup and return dates and times above.', true);
      (!pickupInput?.value ? pickupInput : returnInput)?.focus();
      return;
    }

    const start = parseLocalDateTime(state.pickupDate, state.pickupTime);
    const end = parseLocalDateTime(state.returnDate, state.returnTime);
    if (!start || !end || end <= start) {
      setStatusMessage('Return date & time must be after pickup date & time.', true);
      returnInput?.focus();
      return;
    }

    const fullName = document.getElementById('fullName')?.value.trim();
    const email = document.getElementById('email')?.value.trim();
    const phone = document.getElementById('phone')?.value.trim();
    if (!fullName || !email || !phone) {
      setStatusMessage('Please fill in your full name, email, and phone number.', true);
      return;
    }

    const serviceType = serviceSelect?.selectedOptions?.[0]?.textContent?.trim() || 'Self-Driven Rental';
    const car = FLEET[activeVehicleKey].name;
    const days = calculateDays();
    const estimatedTotal = document.getElementById('bookingTotal')?.textContent || '';

    const ctaText = submitBtn?.querySelector('.summary__cta-text');
    if (submitBtn) submitBtn.disabled = true;
    if (ctaText) ctaText.textContent = 'Submitting...';
    setStatusMessage('');

    try {
      const res = await fetch('/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName,
          email,
          phone,
          car,
          vehicleKey: activeVehicleKey,
          location: state.location,
          serviceType,
          days,
          pickupDate: state.pickupDate,
          pickupTime: formatTime12h(state.pickupTime),
          returnDate: state.returnDate,
          returnTime: formatTime12h(state.returnTime),
          estimatedTotal,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not complete booking.');
      }

      const reference = data.reference || `GD-${Date.now().toString().slice(-6)}`;
      localStorage.setItem(
        'lastBookingConfirmation',
        JSON.stringify({
          reference,
          name: fullName,
          email,
          phone,
          car,
          location: state.location,
          serviceType,
          days,
          pickupDate: state.pickupDate,
          pickupTime: formatTime12h(state.pickupTime),
          returnDate: state.returnDate,
          returnTime: formatTime12h(state.returnTime),
          estimatedTotal,
        })
      );

      window.location.href = `/thankyou?ref=${encodeURIComponent(reference)}`;
    } catch (err) {
      setStatusMessage(err.message || 'Network error while submitting booking.', true);
      if (submitBtn) submitBtn.disabled = false;
      if (ctaText) ctaText.textContent = 'Complete Booking';
    }
  });

  render();
});
