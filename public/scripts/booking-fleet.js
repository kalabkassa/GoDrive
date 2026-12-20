const GO_DRIVE_FLEET = {
  economy: {
    category: "01 • Compact & Economy",
    name: "Toyota Yaris",
    image: "/image/yaris.png",
    dailyRate: 2800,
    seats: "4 Seats",
    transmission: "Automatic",
    driverMode: "Self-Driven or Chauffeur Available",
    features: ["City Commuter", "Air Conditioning", "Bluetooth", "Fuel Efficient"]
  },
  suv: {
    category: "02 • Mid-Size & Executive SUV",
    name: "Executive SUV",
    image: "/image/hero3.png",
    dailyRate: 6500,
    seats: "5–7 Seats",
    transmission: "AWD / Automatic",
    driverMode: "Chauffeur Recommended",
    features: ["Spacious Cabin", "Navigation", "Climate Control", "Diplomatic Ready"]
  },
  offroad: {
    category: "03 • 4x4 Off-Road & Pickups",
    name: "4x4 Field Cruiser",
    image: "/image/hero2.png",
    dailyRate: 7800,
    seats: "5 Seats",
    transmission: "4WD Manual / Auto",
    driverMode: "Cross-Country & NGO Approved",
    features: ["High Clearance", "All-Terrain Tires", "Cargo Bed", "24/7 Roadside"]
  },
  vans: {
    category: "04 • Vans & Minibuses",
    name: "Group Shuttle Van",
    image: "/image/hero1.png",
    dailyRate: 8500,
    seats: "12–15 Seats",
    transmission: "Manual / Automatic",
    driverMode: "Chauffeur Included Option",
    features: ["Event Logistics", "Luggage Bay", "AC Rows", "Group Transfers"]
  },
  luxury: {
    category: "05 • Luxury & Comfort",
    name: "VIP Flagship Sedan / SUV",
    image: "/image/hero3.png",
    dailyRate: 12000,
    seats: "4–5 Seats",
    transmission: "Automatic",
    driverMode: "Executive Chauffeur Available",
    features: ["VIP Delegations", "Leather Interior", "Priority Dispatch", "Privacy Glass"]
  },
  ev: {
    category: "06 • EV & Hybrid",
    name: "Zero-Emission Electric SUV",
    image: "/image/hero1.png",
    dailyRate: 4200,
    seats: "5 Seats",
    transmission: "EV Single-Speed",
    driverMode: "Self-Driven or Chauffeur",
    features: ["100% Electric", "Zero Emissions", "Smart Cabin", "Fast Charge Ready"]
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const saved = JSON.parse(localStorage.getItem("goDriveBooking") || "{}");
  let activeKey = params.get("vehicle") || saved.vehicle || "economy";
  if (!GO_DRIVE_FLEET[activeKey]) activeKey = "economy";

  const switcher = document.getElementById("vehicleSwitcher");
  const serviceSelect = document.getElementById("serviceType");
  const days = Math.max(1, Number(params.get("days") || saved.days || 1));

  const formatBirr = (n) => `Br. ${Math.round(n).toLocaleString("en-US")}`;

  function renderVehicle() {
    const car = GO_DRIVE_FLEET[activeKey];
    const selectedOpt = serviceSelect?.selectedOptions?.[0];
    const addonType = serviceSelect?.value || "self-drive";
    const addonRate = Number(selectedOpt?.dataset.addon || 0);
    const addonTotal = addonType === "airport" ? addonRate : addonRate * days;

    document.getElementById("vehicleCategory").textContent = car.category;
    document.getElementById("vehicleName").textContent = car.name;
    document.getElementById("vehicleImage").src = car.image;
    document.getElementById("vehicleImage").alt = car.name;
    document.getElementById("vehiclePrice").textContent = formatBirr(car.dailyRate);
    document.getElementById("vehicleSeats").textContent = car.seats;
    document.getElementById("vehicleTransmission").textContent = car.transmission;
    document.getElementById("driverMode").textContent = car.driverMode;

    const featuresEl = document.getElementById("vehicleFeatures");
    featuresEl.innerHTML = car.features
      .map((f) => `<p class="vehicle__feature">${f}</p>`)
      .join("");

    const rentalSubtotal = car.dailyRate * days;
    const taxFees = (rentalSubtotal + addonTotal) * 0.15;
    const total = rentalSubtotal + addonTotal + taxFees;

    document.getElementById("rentalDaysLabel").textContent = `Car Rental (${days} ${days === 1 ? "day" : "days"})`;
    document.getElementById("rentalSubtotal").textContent = formatBirr(rentalSubtotal);
    document.getElementById("serviceAddonValue").textContent = formatBirr(addonTotal);
    document.getElementById("taxFees").textContent = formatBirr(taxFees);
    document.getElementById("bookingTotal").textContent = formatBirr(total);

    if (switcher) switcher.value = activeKey;
    localStorage.setItem("goDriveBooking", JSON.stringify({ ...saved, vehicle: activeKey, days }));
  }

  switcher?.addEventListener("change", (e) => {
    activeKey = e.target.value;
    const url = new URL(window.location.href);
    url.searchParams.set("vehicle", activeKey);
    window.history.replaceState({}, "", url);
    renderVehicle();
  });

  serviceSelect?.addEventListener("change", renderVehicle);
  renderVehicle();
});
