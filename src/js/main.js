let allCountries = [];
let selectedCountry = null;
let selectedCity = 'Cairo';
let selectedYear = 2026;
let countryDetails = null;
let savedPlans = [];
let allCurrencies = {}; 


const TICKETMASTER_API_KEY = '6NxVu3MViE1iB0VtRwl7G9Uavw9j4q4C';
const EXCHANGE_RATE_API_KEY = '9bbd2de0fff360de65065357';

const elements = {};

function storeElements() {
  elements.countrySelect = document.getElementById('global-country');
  elements.citySelect = document.getElementById('global-city');
  elements.yearSelect = document.getElementById('global-year');
  elements.searchBtn = document.getElementById('global-search-btn');
  elements.clearBtn = document.getElementById('clear-selection-btn');
  elements.pageTitle = document.getElementById('page-title');
  elements.dateTime = document.getElementById('current-datetime');
  elements.countryInfo = document.getElementById('dashboard-country-info');
  elements.selectedDest = document.getElementById('selected-destination');
  elements.loadingOverlay = document.getElementById('loading-overlay');
  elements.loadingText = document.getElementById('loading-text');
  elements.toastContainer = document.getElementById('toast-container');
}

document.addEventListener('DOMContentLoaded', function() {
  console.log('App started!');
  
 
  storeElements();
  loadSavedPlans();
  setupNavigation();
  loadCountries();
  loadCurrencies();
  initSearch();
  initConverter();
  
 
  updateDateTime();
  setInterval(updateDateTime, 1000);
});

async function fetchData(url, errorMsg = 'Failed to fetch data') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(errorMsg);
  return response.json();
}

function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  
  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const viewName = item.getAttribute('data-view');
      switchView(viewName);
      navItems.forEach(nav => nav.classList.remove('active'));
      item.classList.add('active');
    });
  });
  
  
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');
  
  if(mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      sidebarOverlay?.classList.toggle('active');
    });
  }
  
  if(sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      sidebarOverlay?.classList.remove('active');
    });
  }
}

window.switchView = function(viewName) {
  console.log('Switching to view:', viewName);
  
  document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
  const selectedView = document.getElementById(viewName + '-view');
  if (selectedView) {
    selectedView.classList.add('active');
  }
  
  updatePageTitle(viewName);
  
  if (viewName === 'holidays' && selectedCountry) {
    loadHolidays();
  } else if (viewName === 'events' && selectedCountry) {
    loadEvents();
  } else if (viewName === 'weather' && selectedCountry) {
    loadWeather();
  } else if (viewName === 'long-weekends' && selectedCountry) {
    loadLongWeekends();
  } else if (viewName === 'sun-times' && selectedCountry) {
    loadSunTimes();
  } else if (viewName === 'my-plans') {
    displaySavedPlans();
  }
}

function updatePageTitle(viewName) {
  const titles = {
    'dashboard': 'Dashboard',
    'holidays': 'Public Holidays',
    'events': 'Events',
    'weather': 'Weather Forecast',
    'long-weekends': 'Long Weekends',
    'currency': 'Currency Converter',
    'sun-times': 'Sun Times',
    'my-plans': 'My Saved Plans'
  };
  
  if (elements.pageTitle) {
    elements.pageTitle.textContent = titles[viewName] || 'Wanderlust';
  }
}

function updateDateTime() {
  if (!elements.dateTime) return;
  const now = new Date();
  const options = { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  elements.dateTime.textContent = now.toLocaleDateString('en-US', options);
}

async function loadCountries() {
  console.log('Loading countries...');
  showLoading('Loading countries...');
  
  try {
    allCountries = await fetchData(
      'https://date.nager.at/api/v3/AvailableCountries',
      'Failed to load countries'
    );
    console.log('Countries loaded:', allCountries.length); // nice!
    
    fillCountrySelect();
    setDefaultCountry();
    
  } catch (error) {
    console.error('Error loading countries:', error);
    showToast('Failed to load countries. Please refresh the page.', 'error');
  } finally {
    hideLoading();
  }
}

function fillCountrySelect() {
  if (!elements.countrySelect) return;
  
  elements.countrySelect.innerHTML = '<option value="">Select Country</option>' + 
    allCountries.map(country => 
      `<option value="${country.countryCode}">${country.name}</option>`
    ).join('');
}

function setDefaultCountry() {
  if (!elements.countrySelect) return;
  
  elements.countrySelect.value = 'EG';
  selectedCountry = 'EG';
  loadCountryDetails('EG');
}

function initSearch() {
  elements.countrySelect?.addEventListener('change', () => {
    const country = elements.countrySelect.value;
    
    if (!country) {
      selectedCountry = null;
      
      if (elements.citySelect) {
        elements.citySelect.innerHTML = '<option value="">Select a city</option>';
      }
      
      if (elements.countryInfo) {
        elements.countryInfo.innerHTML = '<div class="country-info-placeholder"><div class="placeholder-icon"><i class="fa-solid fa-globe"></i></div><p>Select a country to view information</p></div>';
      }
      
      if (elements.selectedDest) {
        elements.selectedDest.classList.add('hidden');
      }
      
      return;
    }
    
    selectedCountry = country;
    
    const city = elements.citySelect?.value || '';
    const year = elements.yearSelect?.value || '2026';
    
    selectedCity = city;
    selectedYear = year;
    
    console.log('Country changed:', { country, city, year });
    
    loadCountryDetails(country);
  });
  
  elements.citySelect?.addEventListener('change', () => {
    selectedCity = elements.citySelect.value;
    console.log('City changed:', selectedCity);
    const cityNameSpan = document.getElementById('selected-city-name');
    if (cityNameSpan && selectedCity) cityNameSpan.textContent = '• ' + selectedCity;
  });
  
  elements.yearSelect?.addEventListener('change', () => {
    selectedYear = elements.yearSelect.value;
    console.log('Year changed:', selectedYear);
  });
  
  elements.searchBtn?.addEventListener('click', () => {
    const country = elements.countrySelect?.value || '';
    if (!country) return showToast('Please select a country', 'error');
    
    selectedCountry = country;
    selectedCity = elements.citySelect?.value || 'Capital';
    selectedYear = elements.yearSelect?.value || '2026';
    
    console.log('Explore clicked:', { country: selectedCountry, city: selectedCity, year: selectedYear });
    loadCountryDetails(country);
    showToast('Country loaded! Explore the views in the sidebar.', 'success');
  });
  
  elements.clearBtn?.addEventListener('click', () => {
    if (elements.countrySelect) elements.countrySelect.value = '';
    if (elements.citySelect) elements.citySelect.innerHTML = '<option value="">Select a city</option>';
    selectedCountry = null;
    selectedCity = '';
    if (elements.countryInfo) {
      elements.countryInfo.innerHTML = '<div class="country-info-placeholder"><div class="placeholder-icon"><i class="fa-solid fa-globe"></i></div><p>Select a country to view information</p></div>';
    }
    elements.selectedDest?.classList.add('hidden');
  });
}

async function loadCountryDetails(countryCode) {
  console.log('Loading country details for:', countryCode);
  showLoading('Loading country information...');
  
  try {
    const data = await fetchData(
      `https://restcountries.com/v3.1/alpha/${countryCode}`,
      'Failed to load country details'
    );
    countryDetails = data[0];
    
    console.log('Country details loaded:', countryDetails);
    
    const capital = countryDetails.capital ? countryDetails.capital[0] : '';
    if (capital && elements.citySelect) {
      elements.citySelect.innerHTML = `
        <option value="${capital}" selected>${capital}</option>
        <option value="Other">Other City</option>
      `;
      
      selectedCity = capital;
      console.log('City dropdown updated with capital:', capital);
    }
    
    displayCountryInfo();
    updateDashboardStats();
    showSelectedDestination();
    updateCurrencyDropdowns();
    showToast('Country loaded successfully!', 'success');
    
  } catch (error) {
    console.error('Error loading country details:', error);
    showToast('Failed to load country details', 'error');
  } finally {
    hideLoading();
  }
}

function displayCountryInfo() {
  if (!elements.countryInfo || !countryDetails) return;
  
  const name = countryDetails.name.common;
  const officialName = countryDetails.name.official;
  const capital = countryDetails.capital ? countryDetails.capital[0] : 'N/A';
  const population = countryDetails.population.toLocaleString();
  const area = countryDetails.area.toLocaleString();
  const region = countryDetails.region;
  const subregion = countryDetails.subregion;
  const flagUrl = `https://flagcdn.com/w160/${countryDetails.cca2.toLowerCase()}.png`;
  
  const currencies = countryDetails.currencies;
  let currencyText = 'N/A';
  if (currencies) {
    const currencyCode = Object.keys(currencies)[0];
    const currency = currencies[currencyCode];
    currencyText = `${currency.name} (${currencyCode} ${currency.symbol || ''})`;
  }
  
  const languages = countryDetails.languages;
  let languagesText = 'N/A';
  if (languages) {
    languagesText = Object.values(languages).join(', ');
  }
  
  const timezone = countryDetails.timezones ? countryDetails.timezones[0] : 'N/A';
  
  const callingCode = countryDetails.idd ? countryDetails.idd.root + (countryDetails.idd.suffixes ? countryDetails.idd.suffixes[0] : '') : 'N/A';
  
  const drivingSide = countryDetails.car ? countryDetails.car.side : 'N/A';
  
  const startOfWeek = countryDetails.startOfWeek || 'monday';
  
  const borders = countryDetails.borders || [];
  let bordersHTML = '';
 
  borders.forEach(function(border) {
    bordersHTML += `<span class="extra-tag border-tag">${border}</span>`;
  });
  if (bordersHTML === '') {
    bordersHTML = '<span class="extra-tag">No land borders</span>';
  }
  
  const html = `
    <div class="dashboard-country-header">
      <img src="${flagUrl}" alt="${name}" class="dashboard-country-flag">
      <div class="dashboard-country-title">
        <h3>${name}</h3>
        <p class="official-name">${officialName}</p>
        <span class="region"><i class="fa-solid fa-location-dot"></i> ${region} • ${subregion}</span>
      </div>
    </div>
    
    <div class="dashboard-local-time">
      <div class="local-time-display">
        <i class="fa-solid fa-clock"></i>
        <span class="local-time-value" id="country-local-time">--:--:--</span>
        <span class="local-time-zone">${timezone}</span>
      </div>
    </div>
    
    <div class="dashboard-country-grid">
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-building-columns"></i>
        <span class="label">Capital</span>
        <span class="value">${capital}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-users"></i>
        <span class="label">Population</span>
        <span class="value">${population}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-ruler-combined"></i>
        <span class="label">Area</span>
        <span class="value">${area} km²</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-globe"></i>
        <span class="label">Continent</span>
        <span class="value">${region}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-phone"></i>
        <span class="label">Calling Code</span>
        <span class="value">${callingCode}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-car"></i>
        <span class="label">Driving Side</span>
        <span class="value">${drivingSide}</span>
      </div>
      <div class="dashboard-country-detail">
        <i class="fa-solid fa-calendar-week"></i>
        <span class="label">Week Starts</span>
        <span class="value">${startOfWeek}</span>
      </div>
    </div>
    
    <div class="dashboard-country-extras">
      <div class="dashboard-country-extra">
        <h4><i class="fa-solid fa-coins"></i> Currency</h4>
        <div class="extra-tags">
          <span class="extra-tag">${currencyText}</span>
        </div>
      </div>
      <div class="dashboard-country-extra">
        <h4><i class="fa-solid fa-language"></i> Languages</h4>
        <div class="extra-tags">
          <span class="extra-tag">${languagesText}</span>
        </div>
      </div>
      <div class="dashboard-country-extra">
        <h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>
        <div class="extra-tags">
          ${bordersHTML}
        </div>
      </div>
    </div>
    
    <div class="dashboard-country-actions">
      <a href="${countryDetails.maps.googleMaps}" target="_blank" class="btn-map-link">
        <i class="fa-solid fa-map"></i> View on Google Maps
      </a>
    </div>
  `;
  
  elements.countryInfo.innerHTML = html;
  
  updateLocalTime();
  setInterval(updateLocalTime, 1000);
}

function updateLocalTime() {
  const timeElement = document.getElementById('country-local-time');
  if (!timeElement || !countryDetails) return;
  
  const timezone = countryDetails.timezones ? countryDetails.timezones[0] : 'UTC';
  
  try {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    timeElement.textContent = timeString;
  } catch (error) {
    const utcMatch = timezone.match(/UTC([+-]\d{2}):?(\d{2})?/);
    if (utcMatch) {
      const offsetHours = parseInt(utcMatch[1]);
      const offsetMinutes = utcMatch[2] ? parseInt(utcMatch[2]) : 0;
      const totalOffsetMinutes = (offsetHours * 60) + (offsetHours < 0 ? -offsetMinutes : offsetMinutes);
      
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const localTime = new Date(utcTime + (totalOffsetMinutes * 60000));
      
      timeElement.textContent = localTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } else {
      timeElement.textContent = new Date().toLocaleTimeString('en-US', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      console.warn('Invalid timezone:', timezone, '- showing UTC time');
    }
  }
}

function showSelectedDestination() {
  if (!elements.selectedDest || !countryDetails) return;
  
  elements.selectedDest.classList.remove('hidden');
  
  const flagImg = document.getElementById('selected-country-flag');
  const countryNameSpan = document.getElementById('selected-country-name');
  const cityNameSpan = document.getElementById('selected-city-name');
    
  if (flagImg) {
    flagImg.src = `https://flagcdn.com/w80/${countryDetails.cca2.toLowerCase()}.png`;
    flagImg.alt = countryDetails.name.common;
  }
  
  if (countryNameSpan) countryNameSpan.textContent = countryDetails.name.common;
  if (cityNameSpan) cityNameSpan.textContent = '• ' + selectedCity;
}

function updateDashboardStats() {
  const countriesStat = document.getElementById('stat-countries');
  if (countriesStat) {
    countriesStat.textContent = allCountries.length + '+';
  }
}

async function loadHolidays() {
  if (!selectedCountry) return showToast('Please select a country first', 'error');
  
  console.log('Loading holidays...');
  showLoading('Loading holidays...');
  
  try {
    const holidays = await fetchData(
      `https://date.nager.at/api/v3/PublicHolidays/${selectedYear}/${selectedCountry}`,
      'Failed to load holidays'
    );
    console.log('Holidays loaded:', holidays.length);
    
    displayHolidays(holidays);
    
    const holidaysStat = document.getElementById('stat-holidays');
    if (holidaysStat) holidaysStat.textContent = holidays.length;
    
  } catch (error) {
    console.error('Error loading holidays:', error);
    showToast('Failed to load holidays', 'error');
  } finally {
    hideLoading();
  }
}

function displayHolidays(holidays) {
  const holidaysContent = document.getElementById('holidays-content');
  
  if (!holidaysContent) return;
  
  holidaysContent.innerHTML = '';
  
  if (holidays.length === 0) {
    holidaysContent.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="fa-solid fa-calendar-xmark"></i></div><h3>No Holidays Found</h3><p>No public holidays found for this country and year.</p></div>';
    return;
  }
  
  holidays.forEach(function(holiday) {
    const date = new Date(holiday.date);
    const day = date.getDate();
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
    
    const card = document.createElement('div');
    card.className = 'holiday-card';
    card.innerHTML = `
      <div class="holiday-card-header">
        <div class="holiday-date-box">
          <span class="day">${day}</span>
          <span class="month">${month}</span>
        </div>
        <button class="holiday-action-btn" onclick="saveHoliday('${holiday.date}', '${holiday.name.replace(/'/g, "\\'")}', '${holiday.localName.replace(/'/g, "\\'")}', this)">
          <i class="fa-regular fa-heart"></i>
        </button>
      </div>
      <h3>${holiday.name}</h3>
      <p class="holiday-name">${holiday.localName}</p>
      <div class="holiday-card-footer">
        <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${dayName}</span>
        <span class="holiday-type-badge">${holiday.types ? holiday.types[0] : 'Public'}</span>
      </div>
    `;
    
    holidaysContent.appendChild(card);
  });
}

async function loadLongWeekends() {
  if (!selectedCountry) return showToast('Please select a country first', 'error');
  
  console.log('Loading long weekends...');
  showLoading('Loading long weekends...');
  
  try {
    const longWeekends = await fetchData(
      `https://date.nager.at/api/v3/LongWeekend/${selectedYear}/${selectedCountry}`,
      'Failed to load long weekends'
    );
    console.log('Long weekends loaded:', longWeekends.length);
    
    displayLongWeekends(longWeekends);
    
  } catch (error) {
    console.error('Error loading long weekends:', error);
    showToast('Failed to load long weekends', 'error');
  } finally {
    hideLoading();
  }
}

function displayLongWeekends(longWeekends) {
  const lwContent = document.getElementById('lw-content');
  if (!lwContent) return;
  
  if (longWeekends.length === 0) {
    lwContent.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="fa-solid fa-umbrella-beach"></i></div><h3>No Long Weekends Found</h3><p>No long weekend opportunities found for this country and year.</p></div>';
    return;
  }
  
  lwContent.innerHTML = longWeekends.map((lw, index) => {
    const startFormatted = new Date(lw.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endFormatted = new Date(lw.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const needsBridge = lw.needBridgeDay ? 'warning' : 'success';
    const bridgeText = lw.needBridgeDay ? 'Requires taking a bridge day off' : 'No extra days off needed!';
    const bridgeIcon = lw.needBridgeDay ? 'fa-info-circle' : 'fa-check-circle';
    
    return `
      <div class="lw-card">
        <div class="lw-card-header">
          <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${lw.dayCount} Days</span>
          <button class="holiday-action-btn" onclick="savePlan('longweekend', {startDate:'${lw.startDate}',endDate:'${lw.endDate}',dayCount:${lw.dayCount},needBridgeDay:${lw.needBridgeDay},country:'${selectedCountry}',countryName:'${countryDetails?.name.common || ''}',year:${selectedYear}}, this)">
            <i class="fa-regular fa-heart"></i>
          </button>
        </div>
        <h3>Long Weekend #${index + 1}</h3>
        <div class="lw-dates"><i class="fa-regular fa-calendar"></i> ${startFormatted} - ${endFormatted}, ${selectedYear}</div>
        <div class="lw-info-box ${needsBridge}"><i class="fa-solid ${bridgeIcon}"></i> ${bridgeText}</div>
        <div class="lw-days-visual">${renderDays(lw)}</div>
      </div>
    `;
  }).join('');
}

function renderDays(lw) {
  const startDate = new Date(lw.startDate);
  const days = [];
  
  for (let i = 0; i < lw.dayCount; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);
    
    const dayName = currentDate.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = currentDate.getDate();
    const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;
    
    days.push(`
      <div class="lw-day ${isWeekend ? 'weekend' : ''}">
        <span class="name">${dayName}</span>
        <span class="num">${dayNum}</span>
      </div>
    `);
  }
  
  return days.join('');
}

async function loadEvents() {
  console.log('Loading events...');
  
  if (!selectedCountry) {
    showToast('Please select a country first', 'error');
    return;
  }
  
  if (!selectedCity || selectedCity === 'Other') {
    showToast('Please select a specific city for events', 'error');
    return;
  }
  
  showLoading('Loading events from Ticketmaster...');
  
  try {
    const url = `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${TICKETMASTER_API_KEY}&city=${encodeURIComponent(selectedCity)}&countryCode=${selectedCountry}&size=20&sort=date,asc`;
    
    console.log('Fetching events from:', url.replace(TICKETMASTER_API_KEY, 'API_KEY_HIDDEN'));
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Response Error:', response.status, errorText);
      throw new Error(`API returned ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('API Response:', data);
    
    let events = [];
    if (data._embedded && data._embedded.events) {
      events = data._embedded.events;
      console.log(`✅ Found ${events.length} real events from Ticketmaster`);
    }
    
    displayEvents(events);
    
    const eventsStat = document.getElementById('stat-events');
    if (eventsStat) {
      eventsStat.textContent = events.length;
    }
    
    hideLoading();
    
    if (events.length === 0) {
      showToast(`No events found in ${selectedCity}. Try a different city or country.`, 'info');
    } else {
      showToast(`Found ${events.length} events in ${selectedCity}!`, 'success');
    }
    
  } catch (error) {
    console.error('❌ Error loading events:', error);
    hideLoading();
    
    showToast('Failed to load events. Check console for details.', 'error');
    
    const eventsContent = document.getElementById('events-content');
    if (eventsContent) {
      eventsContent.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon error"><i class="fa-solid fa-exclamation-triangle"></i></div>
          <h3>Failed to Load Events</h3>
          <p>Error: ${error.message}</p>
          <p>Please check your API key and internet connection.</p>
          <button class="btn-primary" onclick="loadEvents()">
            <i class="fa-solid fa-rotate"></i> Try Again
          </button>
        </div>
      `;
    }
  }
}

function displayEvents(events) {
  const eventsContent = document.getElementById('events-content');
  
  if (!eventsContent) return;
  
  eventsContent.innerHTML = '';
  
  if (events.length === 0) {
    eventsContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-ticket"></i></div>
        <h3>No Events Found</h3>
        <p>No events found in ${selectedCity}, ${countryDetails ? countryDetails.name.common : selectedCountry}.</p>
        <p>Try selecting a different city or check back later.</p>
        <button class="btn-primary" onclick="switchView('dashboard')">
          <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
        </button>
      </div>
    `;
    return;
  }
  
  eventsContent.innerHTML = events.map(event => {
    const { name: eventName = 'Unnamed Event', dates, images, _embedded, classifications, url: eventUrl = '#' } = event;
    const eventDate = dates.start.localDate;
    const eventTime = dates.start.localTime || '00:00:00';
    const eventImage = images?.[0]?.url || 'https://via.placeholder.com/400x200';
    const eventVenue = _embedded?.venues?.[0]?.name || 'Venue TBA';
    const eventCategory = classifications?.[0]?.segment?.name || 'Other';
    
    const safeEventName = (eventName || '').replace(/'/g, "\\'");
    const safeEventVenue = (eventVenue || '').replace(/'/g, "\\'");
    const safeEventCategory = (eventCategory || '').replace(/'/g, "\\'");
    
    const formattedDate = new Date(eventDate + 'T' + eventTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const formattedTime = new Date(eventDate + 'T' + eventTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    return `
      <div class="event-card">
        <div class="event-card-image">
          <img src="${eventImage}" alt="${eventName}">
          <span class="event-card-category">${eventCategory}</span>
          <button class="event-card-save" onclick="savePlan('event', {name:'${safeEventName}',date:'${eventDate}',time:'${eventTime}',venue:'${safeEventVenue}',category:'${safeEventCategory}',city:'${selectedCity}',country:'${selectedCountry}',countryName:'${countryDetails?.name.common || ''}'}, this)">
            <i class="fa-regular fa-heart"></i>
          </button>
        </div>
        <div class="event-card-body">
          <h3>${eventName}</h3>
          <div class="event-card-info">
            <div><i class="fa-regular fa-calendar"></i>${formattedDate} at ${formattedTime}</div>
            <div><i class="fa-solid fa-location-dot"></i>${eventVenue}, ${selectedCity}</div>
          </div>
          <div class="event-card-footer">
            <button class="btn-event" onclick="savePlan('event', {name:'${safeEventName}',date:'${eventDate}',time:'${eventTime}',venue:'${safeEventVenue}',category:'${safeEventCategory}',city:'${selectedCity}',country:'${selectedCountry}',countryName:'${countryDetails?.name.common || ''}'}, this)">
              <i class="fa-regular fa-heart"></i> Save
            </button>
            <a href="${eventUrl}" class="btn-buy-ticket" target="_blank">
              <i class="fa-solid fa-ticket"></i> Buy Tickets
            </a>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function loadWeather() {
  console.log('Loading weather...');
  
  if (!selectedCountry || !countryDetails) {
    showToast('Please select a country first', 'error');
    return;
  }
  
  const coords = countryDetails.capitalInfo.latlng;
  if (!coords || coords.length < 2) {
    showToast('No coordinates available for this country', 'error');
    return;
  }
  
  const lat = coords[0];
  const lon = coords[1];
  
  showLoading('Loading weather...');
  
  try {
    const weatherData = await fetchData(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum&timezone=auto`,
      'Failed to load weather'
    );
    console.log('Weather loaded:', weatherData);
    
    displayWeather(weatherData);
    
  } catch (error) {
    console.error('Error loading weather:', error);
    showToast('Failed to load weather', 'error');
  } finally {
    hideLoading();
  }
}

function getWeatherIcon(code) {
  const weatherCodes = {
    0: { icon: 'fa-sun', desc: 'Clear sky', class: 'weather-sunny' },
    1: { icon: 'fa-cloud-sun', desc: 'Mainly clear', class: 'weather-sunny' },
    2: { icon: 'fa-cloud-sun', desc: 'Partly cloudy', class: 'weather-cloudy' },
    3: { icon: 'fa-cloud', desc: 'Overcast', class: 'weather-cloudy' },
    45: { icon: 'fa-smog', desc: 'Foggy', class: 'weather-foggy' },
    48: { icon: 'fa-smog', desc: 'Foggy', class: 'weather-foggy' },
    51: { icon: 'fa-cloud-rain', desc: 'Light drizzle', class: 'weather-rainy' },
    53: { icon: 'fa-cloud-rain', desc: 'Drizzle', class: 'weather-rainy' },
    55: { icon: 'fa-cloud-rain', desc: 'Heavy drizzle', class: 'weather-rainy' },
    61: { icon: 'fa-cloud-rain', desc: 'Slight rain', class: 'weather-rainy' },
    63: { icon: 'fa-cloud-showers-heavy', desc: 'Moderate rain', class: 'weather-rainy' },
    65: { icon: 'fa-cloud-showers-heavy', desc: 'Heavy rain', class: 'weather-rainy' },
    71: { icon: 'fa-snowflake', desc: 'Slight snow', class: 'weather-snowy' },
    73: { icon: 'fa-snowflake', desc: 'Snow', class: 'weather-snowy' },
    75: { icon: 'fa-snowflake', desc: 'Heavy snow', class: 'weather-snowy' },
    95: { icon: 'fa-cloud-bolt', desc: 'Thunderstorm', class: 'weather-stormy' }
  };
  
  return weatherCodes[code] || { icon: 'fa-cloud', desc: 'Unknown', class: 'weather-default' };
}

function displayWeather(weatherData) {
  const weatherContent = document.getElementById('weather-content');
  
  if (!weatherContent) return;
  
  const current = weatherData.current;
  const currentTemp = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature);
  const humidity = current.relative_humidity_2m;
  const windSpeed = Math.round(current.wind_speed_10m);
  const precipitation = current.precipitation;
  const weatherCode = current.weather_code;
  
  const weatherInfo = getWeatherIcon(weatherCode);
  
  const daily = weatherData.daily;
  const today = new Date().toISOString().split('T')[0];
  
  const currentWeatherHTML = `
    <div class="weather-hero-card ${weatherInfo.class}">
      <div class="weather-location">
        <i class="fa-solid fa-location-dot"></i>
        <span>${selectedCity}</span>
        <span class="weather-time">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
      </div>
      <div class="weather-hero-main">
        <div class="weather-hero-left">
          <div class="weather-hero-icon"><i class="fa-solid ${weatherInfo.icon}"></i></div>
          <div class="weather-hero-temp">
            <span class="temp-value">${currentTemp}</span>
            <span class="temp-unit">°C</span>
          </div>
        </div>
        <div class="weather-hero-right">
          <div class="weather-condition">${weatherInfo.desc}</div>
          <div class="weather-feels">Feels like ${feelsLike}°C</div>
          <div class="weather-high-low">
            <span class="high"><i class="fa-solid fa-arrow-up"></i> ${Math.round(daily.temperature_2m_max[0])}°</span>
            <span class="low"><i class="fa-solid fa-arrow-down"></i> ${Math.round(daily.temperature_2m_min[0])}°</span>
          </div>
        </div>
      </div>
    </div>
  `;
  
  const detailsHTML = `
    <div class="weather-details-grid">
      <div class="weather-detail-card">
        <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
        <div class="detail-info">
          <span class="detail-label">Humidity</span>
          <span class="detail-value">${humidity}%</span>
        </div>
      </div>
      <div class="weather-detail-card">
        <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
        <div class="detail-info">
          <span class="detail-label">Wind</span>
          <span class="detail-value">${windSpeed} km/h</span>
        </div>
      </div>
      <div class="weather-detail-card">
        <div class="detail-icon uv"><i class="fa-solid fa-sun"></i></div>
        <div class="detail-info">
          <span class="detail-label">UV Index</span>
          <span class="detail-value">6</span>
        </div>
      </div>
      <div class="weather-detail-card">
        <div class="detail-icon precip"><i class="fa-solid fa-cloud-rain"></i></div>
        <div class="detail-info">
          <span class="detail-label">Precipitation</span>
          <span class="detail-value">${precipitation}%</span>
        </div>
      </div>
    </div>
  `;
  
  let forecastHTML = '<div class="weather-section"><h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3><div class="forecast-list">';
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(daily.time[i]);
    const dayName = i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
    const dayDate = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    const maxTemp = Math.round(daily.temperature_2m_max[i]);
    const minTemp = Math.round(daily.temperature_2m_min[i]);
    const dayWeatherCode = daily.weather_code[i];
    const dayWeatherInfo = getWeatherIcon(dayWeatherCode);
    const precip = daily.precipitation_sum[i];
    
    const todayClass = i === 0 ? 'today' : '';
    const precipHTML = precip > 0 ? `<div class="forecast-precip"><i class="fa-solid fa-droplet"></i><span>${Math.round(precip)}%</span></div>` : '<div class="forecast-precip"></div>';
    
    forecastHTML += `
      <div class="forecast-day ${todayClass}">
        <div class="forecast-day-name">
          <span class="day-label">${dayName}</span>
          <span class="day-date">${dayDate}</span>
        </div>
        <div class="forecast-icon"><i class="fa-solid ${dayWeatherInfo.icon}"></i></div>
        <div class="forecast-temps">
          <span class="temp-max">${maxTemp}°</span>
          <span class="temp-min">${minTemp}°</span>
        </div>
        ${precipHTML}
      </div>
    `;
  }
  
  forecastHTML += '</div></div>';
  
  weatherContent.innerHTML = currentWeatherHTML + detailsHTML + forecastHTML;
}

async function loadSunTimes() {
  console.log('Loading sun times...');
  
  if (!selectedCountry || !countryDetails) {
    showToast('Please select a country first', 'error');
    return;
  }
  
  const coords = countryDetails.capitalInfo.latlng;
  if (!coords || coords.length < 2) {
    showToast('No coordinates available for this country', 'error');
    return;
  }
  
  const lat = coords[0];
  const lng = coords[1];
  const date = new Date().toISOString().split('T')[0];
  
  showLoading('Loading sun times...');
  
  try {
    const data = await fetchData(
      `https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&date=${date}&formatted=0`,
      'Failed to load sun times'
    );
    console.log('Sun times loaded:', data);
    
    if (data.status !== 'OK') throw new Error('Invalid sun times data');
    displaySunTimes(data.results);
    
  } catch (error) {
    console.error('Error loading sun times:', error);
    showToast('Failed to load sun times', 'error');
  } finally {
    hideLoading();
  }
}

function displaySunTimes(sunData) {
  const sunTimesContent = document.getElementById('sun-times-content');
  
  if (!sunTimesContent) return;
  
  
  const timezone = countryDetails.timezones ? countryDetails.timezones[0] : 'UTC';
  
  function formatTime(utcTime) {
    try {
      const date = new Date(utcTime);
      return date.toLocaleTimeString('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return '--:--';
    }
  }
  
  const sunrise = formatTime(sunData.sunrise);
  const sunset = formatTime(sunData.sunset);
  const solarNoon = formatTime(sunData.solar_noon);
  const dawn = formatTime(sunData.civil_twilight_begin);
  const dusk = formatTime(sunData.civil_twilight_end);
  
  const dayLengthSeconds = sunData.day_length;
  const hours = Math.floor(dayLengthSeconds / 3600);
  const minutes = Math.floor((dayLengthSeconds % 3600) / 60);
  const dayLength = `${hours}h ${minutes}m`;
  
  const dayPercentage = ((dayLengthSeconds / 86400) * 100).toFixed(1);
  
  const html = `
    <div class="sun-main-card">
      <div class="sun-main-header">
        <div class="sun-location">
          <h2><i class="fa-solid fa-location-dot"></i> ${selectedCity}</h2>
          <p>Sun times for your selected location</p>
        </div>
        <div class="sun-date-display">
          <div class="date">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
          <div class="day">${new Date().toLocaleDateString('en-US', { weekday: 'long' })}</div>
        </div>
      </div>
      
      <div class="sun-times-grid">
        <div class="sun-time-card dawn">
          <div class="icon"><i class="fa-solid fa-moon"></i></div>
          <div class="label">Dawn</div>
          <div class="time">${dawn}</div>
          <div class="sub-label">Civil Twilight</div>
        </div>
        <div class="sun-time-card sunrise">
          <div class="icon"><i class="fa-solid fa-sun"></i></div>
          <div class="label">Sunrise</div>
          <div class="time">${sunrise}</div>
          <div class="sub-label">Golden Hour Start</div>
        </div>
        <div class="sun-time-card noon">
          <div class="icon"><i class="fa-solid fa-sun"></i></div>
          <div class="label">Solar Noon</div>
          <div class="time">${solarNoon}</div>
          <div class="sub-label">Sun at Highest</div>
        </div>
        <div class="sun-time-card sunset">
          <div class="icon"><i class="fa-solid fa-sun"></i></div>
          <div class="label">Sunset</div>
          <div class="time">${sunset}</div>
          <div class="sub-label">Golden Hour End</div>
        </div>
        <div class="sun-time-card dusk">
          <div class="icon"><i class="fa-solid fa-moon"></i></div>
          <div class="label">Dusk</div>
          <div class="time">${dusk}</div>
          <div class="sub-label">Civil Twilight</div>
        </div>
        <div class="sun-time-card daylight">
          <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
          <div class="label">Day Length</div>
          <div class="time">${dayLength}</div>
          <div class="sub-label">Total Daylight</div>
        </div>
      </div>
    </div>
    
    <div class="day-length-card">
      <h3><i class="fa-solid fa-chart-pie"></i> Daylight Distribution</h3>
      <div class="day-progress">
        <div class="day-progress-bar">
          <div class="day-progress-fill" style="width: ${dayPercentage}%"></div>
        </div>
      </div>
      <div class="day-length-stats">
        <div class="day-stat">
          <div class="value">${dayLength}</div>
          <div class="label">Daylight</div>
        </div>
        <div class="day-stat">
          <div class="value">${dayPercentage}%</div>
          <div class="label">of 24 Hours</div>
        </div>
        <div class="day-stat">
          <div class="value">${24 - hours}h ${60 - minutes}m</div>
          <div class="label">Darkness</div>
        </div>
      </div>
    </div>
  `;
  
  sunTimesContent.innerHTML = html;
}

async function loadCurrencies() {
  console.log('Loading currencies...');
  
  try {
    const data = await fetchData(
      `https://v6.exchangerate-api.com/v6/${EXCHANGE_RATE_API_KEY}/codes`,
      'Failed to load currencies'
    );
    
    if (data.result === 'success' && data.supported_codes) {
      data.supported_codes.forEach(currency => {
        allCurrencies[currency[0]] = currency[1];
      });
      
      console.log('Currencies loaded:', Object.keys(allCurrencies).length);
      
      fillCurrencySelects();
    } else {
      throw new Error('Invalid currency data');
    }
    
  } catch (error) {
    console.error('Error loading currencies:', error);
    allCurrencies = {
      'USD': 'United States Dollar',
      'EUR': 'Euro',
      'GBP': 'British Pound Sterling',
      'JPY': 'Japanese Yen',
      'AUD': 'Australian Dollar',
      'CAD': 'Canadian Dollar',
      'CHF': 'Swiss Franc',
      'CNY': 'Chinese Yuan',
      'INR': 'Indian Rupee',
      'EGP': 'Egyptian Pound',
      'SAR': 'Saudi Riyal',
      'AED': 'UAE Dirham',
      'TRY': 'Turkish Lira',
      'MXN': 'Mexican Peso',
      'BRL': 'Brazilian Real'
    };
    fillCurrencySelects();
  }
}

function fillCurrencySelects() {
  const fromSelect = document.getElementById('currency-from');
  const toSelect = document.getElementById('currency-to');
  if (!fromSelect || !toSelect) return;
  
  const currentFrom = fromSelect.value || 'USD';
  const currentTo = toSelect.value || 'EGP';
  const sortedCodes = Object.keys(allCurrencies).sort();
  
  const createOptions = (selectedCode) => sortedCodes.map(code => {
    const name = allCurrencies[code];
    const displayName = name.length > 25 ? name.substring(0, 25) + '...' : name;
    const selected = code === selectedCode ? 'selected' : '';
    return `<option value="${code}" title="${code} - ${name}" ${selected}>${code} - ${displayName}</option>`;
  }).join('');
  
  fromSelect.innerHTML = createOptions(currentFrom);
  toSelect.innerHTML = createOptions(currentTo);
  console.log('Currency dropdowns populated with', sortedCodes.length, 'currencies');
}

function updateCurrencyDropdowns() {
  if (!countryDetails || !countryDetails.currencies) return;
  
  const toSelect = document.getElementById('currency-to');
  if (!toSelect) return;
  
  const currencyCodes = Object.keys(countryDetails.currencies);
  if (currencyCodes.length > 0) {
    const countryCurrency = currencyCodes[0];
    
    if (allCurrencies[countryCurrency]) {
      toSelect.value = countryCurrency;
      console.log('Auto-selected currency:', countryCurrency);
    }
  }
}

function initConverter() {
  document.getElementById('convert-btn')?.addEventListener('click', () => convertCurrency());
  document.getElementById('swap-currencies-btn')?.addEventListener('click', () => swapCurrencies());
}

async function convertCurrency() {
  const amountInput = document.getElementById('currency-amount');
  const fromSelect = document.getElementById('currency-from');
  const toSelect = document.getElementById('currency-to');
  const resultDiv = document.getElementById('currency-result');
  
  if (!amountInput || !fromSelect || !toSelect || !resultDiv) return;
  
  const amount = parseFloat(amountInput.value);
  const fromCurrency = fromSelect.value;
  const toCurrency = toSelect.value;
  
  if (!amount || amount <= 0) {
    showToast('Please enter a valid amount', 'error');
    return;
  }
  
  showLoading('Converting currency...');
  
  try {
    const url = `https://v6.exchangerate-api.com/v6/${EXCHANGE_RATE_API_KEY}/pair/${fromCurrency}/${toCurrency}/${amount}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error('Failed to convert currency');
    }
    
    const data = await response.json();
    
    if (data.result === 'success') {
      const convertedAmount = data.conversion_result.toFixed(2);
      const rate = data.conversion_rate.toFixed(4);
      
      resultDiv.innerHTML = `
        <div class="conversion-display">
          <div class="conversion-from">
            <span class="amount">${amount.toFixed(2)}</span>
            <span class="currency-code">${fromCurrency}</span>
          </div>
          <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
          <div class="conversion-to">
            <span class="amount">${convertedAmount}</span>
            <span class="currency-code">${toCurrency}</span>
          </div>
        </div>
        <div class="exchange-rate-info">
          <p>1 ${fromCurrency} = ${rate} ${toCurrency}</p>
          <small>Last updated: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</small>
        </div>
      `;
      
      resultDiv.style.display = 'block';
      
      hideLoading();
      showToast('Currency converted successfully!', 'success');
      
    } else {
      throw new Error('Conversion failed');
    }
    
  } catch (error) {
    console.error('Error converting currency:', error);
    hideLoading();
    showToast('Failed to convert currency. Check your API key.', 'error');
    
    const mockRate = 30.90;
    const mockResult = (amount * mockRate).toFixed(2);
    
    resultDiv.innerHTML = `
      <div class="conversion-display">
        <div class="conversion-from">
          <span class="amount">${amount.toFixed(2)}</span>
          <span class="currency-code">${fromCurrency}</span>
        </div>
        <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
        <div class="conversion-to">
          <span class="amount">${mockResult}</span>
          <span class="currency-code">${toCurrency}</span>
        </div>
      </div>
      <div class="exchange-rate-info">
        <p>1 ${fromCurrency} = ${mockRate} ${toCurrency} (Sample Rate)</p>
        <small>Using sample data - API key may be invalid</small>
      </div>
    `;
    
    resultDiv.style.display = 'block';
  }
}

function swapCurrencies() {
  const fromSelect = document.getElementById('currency-from');
  const toSelect = document.getElementById('currency-to');
  
  if (!fromSelect || !toSelect) return;
  
  const temp = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = temp;
}

window.savePlan = function(type, data, buttonElement) {
  const plan = { type, ...data, savedAt: new Date().toISOString() };
  savedPlans.push(plan);
  localStorage.setItem('wanderlust_plans', JSON.stringify(savedPlans));
  
  updatePlansCount();
  
  if (buttonElement) {
    const icon = buttonElement.querySelector('i');
    if (icon) {
      icon.classList.remove('fa-regular');
      icon.classList.add('fa-solid');
      buttonElement.classList.add('saved');
    }
  }
  
  const messages = {
    holiday: 'Holiday saved to My Plans!',
    event: 'Event saved to My Plans!',
    longweekend: 'Long weekend saved to My Plans!'
  };
  showToast(messages[type] || 'Saved to My Plans!', 'success');
  
  if (buttonElement) {
    const icon = buttonElement.querySelector('i');
    if (icon) {
      icon.classList.remove('fa-regular');
      icon.classList.add('fa-solid');
      buttonElement.classList.add('saved');
    }
  }
  
  console.log(`${type} saved:`, plan);
}

window.saveHoliday = (date, name, localName, btn) => savePlan('holiday', {date, name, localName, country: selectedCountry, countryName: countryDetails?.name.common || ''}, btn);
window.saveEvent = (name, date, time, venue, category, btn) => savePlan('event', {name, date, time, venue, category, city: selectedCity, country: selectedCountry, countryName: countryDetails?.name.common || ''}, btn);
window.saveLongWeekend = (startDate, endDate, dayCount, needBridgeDay, btn) => savePlan('longweekend', {startDate, endDate, dayCount, needBridgeDay, country: selectedCountry, countryName: countryDetails?.name.common || '', year: selectedYear}, btn);

function loadSavedPlans() {
  const stored = localStorage.getItem('wanderlust_plans');
  if (stored) {
    try {
      savedPlans = JSON.parse(stored);
      console.log('Loaded saved plans:', savedPlans.length);
      updatePlansCount();
    } catch (error) {
      console.error('Error loading saved plans:', error);
      savedPlans = [];
    }
  }
}

function updatePlansCount() {
  const count = savedPlans.length;
  
  const badge = document.getElementById('plans-count');
  if (badge) {
    badge.textContent = count;
    if (count > 0) {
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }
  
  const statSaved = document.getElementById('stat-saved');
  if (statSaved) {
    statSaved.textContent = count;
  }
  
  updateFilterCounts();
}

function updateFilterCounts() {
  const allCount = savedPlans.length;
  const holidayCount = savedPlans.filter(p => p.type === 'holiday').length;
  const eventCount = savedPlans.filter(p => p.type === 'event').length;
  const lwCount = savedPlans.filter(p => p.type === 'longweekend').length;
  
  const allCountEl = document.getElementById('filter-all-count');
  const holidayCountEl = document.getElementById('filter-holiday-count');
  const eventCountEl = document.getElementById('filter-event-count');
  const lwCountEl = document.getElementById('filter-lw-count');
  
  if (allCountEl) allCountEl.textContent = allCount;
  if (holidayCountEl) holidayCountEl.textContent = holidayCount;
  if (eventCountEl) eventCountEl.textContent = eventCount;
  if (lwCountEl) lwCountEl.textContent = lwCount;
}

function displaySavedPlans() {
  const plansContent = document.getElementById('plans-content');
  if (!plansContent) return;
  
  if (savedPlans.length === 0) {
    plansContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
        <h3>No Saved Plans Yet</h3>
        <p>Start exploring and save holidays, events, or long weekends you like!</p>
        <button class="btn-primary" onclick="switchView('dashboard')">
          <i class="fa-solid fa-compass"></i> Start Exploring
        </button>
      </div>
    `;
    return;
  }
  
  plansContent.innerHTML = '';
  savedPlans.forEach((plan, index) => {
    plansContent.appendChild(createPlanCard(plan, index));
  });
  
  initFilters();
  
  const clearAllBtn = document.getElementById('clear-all-plans-btn');
  if (clearAllBtn) {
    clearAllBtn.onclick = function() {
      if (confirm('Are you sure you want to clear all saved plans?')) {
        clearAllPlans();
      }
    };
  }
}


function createPlanCard(plan, index) {
  const card = document.createElement('div');
  card.className = 'plan-card';
  card.setAttribute('data-type', plan.type);
  
  let cardContent = '';
  
  if (plan.type === 'holiday') {
    const date = new Date(plan.date);
    const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    
    cardContent = `
      <div class="plan-card-type holiday">Holiday</div>
      <div class="plan-card-content">
        <h4>${plan.name}</h4>
        <div class="plan-card-details">
          <div><i class="fa-regular fa-calendar"></i>${formattedDate}</div>
          <div><i class="fa-solid fa-flag"></i>${plan.countryName}</div>
        </div>
        <div class="plan-card-actions">
          <button class="btn-plan-remove" onclick="removePlan(${index})">
            <i class="fa-solid fa-trash"></i> Remove
          </button>
        </div>
      </div>
    `;
  } else if (plan.type === 'event') {
    const date = new Date(plan.date + 'T' + plan.time);
    const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    cardContent = `
      <div class="plan-card-type event">Event</div>
      <div class="plan-card-content">
        <h4>${plan.name}</h4>
        <div class="plan-card-details">
          <div><i class="fa-regular fa-calendar"></i>${formattedDate} at ${formattedTime}</div>
          <div><i class="fa-solid fa-location-dot"></i>${plan.venue}, ${plan.city}</div>
          <div><i class="fa-solid fa-tag"></i>${plan.category}</div>
        </div>
        <div class="plan-card-actions">
          <button class="btn-plan-remove" onclick="removePlan(${index})">
            <i class="fa-solid fa-trash"></i> Remove
          </button>
        </div>
      </div>
    `;
  } else if (plan.type === 'longweekend') {
    const startDate = new Date(plan.startDate);
    const endDate = new Date(plan.endDate);
    const startFormatted = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endFormatted = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    
    cardContent = `
      <div class="plan-card-type longweekend">Long Weekend</div>
      <div class="plan-card-content">
        <h4>${plan.dayCount}-Day Long Weekend</h4>
        <div class="plan-card-details">
          <div><i class="fa-regular fa-calendar"></i>${startFormatted} - ${endFormatted}, ${plan.year}</div>
          <div><i class="fa-solid fa-flag"></i>${plan.countryName}</div>
          <div><i class="fa-solid fa-info-circle"></i>${plan.needBridgeDay ? 'Needs bridge day' : 'No extra days needed'}</div>
        </div>
        <div class="plan-card-actions">
          <button class="btn-plan-remove" onclick="removePlan(${index})">
            <i class="fa-solid fa-trash"></i> Remove
          </button>
        </div>
      </div>
    `;
  }
  
  card.innerHTML = cardContent;
  return card;
}

function initFilters() {
  const filterButtons = document.querySelectorAll('.plan-filter');
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      filterButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      filterPlans(button.getAttribute('data-filter'));
    });
  });
}

function filterPlans(type) {
  document.querySelectorAll('.plan-card').forEach(card => {
    card.style.display = (type === 'all' || card.getAttribute('data-type') === type) ? 'block' : 'none';
  });
}

window.removePlan = function(index) {
  savedPlans.splice(index, 1);
  localStorage.setItem('wanderlust_plans', JSON.stringify(savedPlans));
  
  updatePlansCount();
  displaySavedPlans();
  showToast('Plan removed', 'info');
}

function clearAllPlans() {
  
  savedPlans = [];
  localStorage.setItem('wanderlust_plans', JSON.stringify(savedPlans));
  
  updatePlansCount();
  displaySavedPlans();
  showToast('All plans cleared', 'info');
}

function showLoading(message = 'Loading...') {
  if (elements.loadingOverlay) {
    elements.loadingOverlay.classList.remove('hidden');
  }
  
  if (elements.loadingText) {
    elements.loadingText.textContent = message;
  }
}

function hideLoading() {
  if (elements.loadingOverlay) {
    elements.loadingOverlay.classList.add('hidden');
  }
}

function showToast(message, type = 'info') {
  if (!elements.toastContainer) return;
  
  const toast = document.createElement('div');
  toast.className = 'toast ' + type;
  
  const icons = {
    success: 'fa-check-circle',
    error: 'fa-exclamation-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-info-circle'
  };
  const icon = icons[type] || icons.info;
  
  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
    <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
  `;
  
  elements.toastContainer.appendChild(toast);
  
  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
 
  setTimeout(() => toast.remove(), 5000);
}

document.addEventListener('DOMContentLoaded', () => {
  
  document.querySelectorAll('.quick-action-btn').forEach(button => {
    button.addEventListener('click', () => switchView(button.getAttribute('data-action')));
  });
  
  document.getElementById('start-exploring-btn')?.addEventListener('click', () => switchView('dashboard'));
});