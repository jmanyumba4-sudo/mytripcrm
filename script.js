(function () {
  var isFileProtocol = window.location.protocol === 'file:';
  var isLiveVercelLanding = window.location.hostname === 'touristitinerary.vercel.app';
  var crmOrigin = isFileProtocol
    ? 'http://127.0.0.1:8787'
    : isLiveVercelLanding
      ? 'https://crm-touristitinerary.vercel.app'
      : '';

  var loginUrl = crmOrigin + '/supertravelagency/login';
  var registerUrl = crmOrigin + '/supertravelagency/login?tab=register';

  document.querySelectorAll('[data-crm-login]').forEach(function (el) {
    el.setAttribute('href', loginUrl);
  });

  document.querySelectorAll('[data-crm-register]').forEach(function (el) {
    el.setAttribute('href', registerUrl);
  });

  // When opened via local file:// double-click, automatically resolve clean extensionless paths to .html
  if (isFileProtocol) {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (
        !href ||
        href.charAt(0) === '#' ||
        href.indexOf('http') === 0 ||
        href.indexOf('mailto:') === 0 ||
        href.indexOf('tel:') === 0 ||
        href.indexOf('/supertravelagency') === 0
      ) {
        return;
      }
      var hashIdx = href.indexOf('#');
      var noHash = hashIdx === -1 ? href : href.slice(0, hashIdx);
      var hashPart = hashIdx === -1 ? '' : href.slice(hashIdx);
      var qIdx = noHash.indexOf('?');
      var pathPart = qIdx === -1 ? noHash : noHash.slice(0, qIdx);
      var queryPart = qIdx === -1 ? '' : noHash.slice(qIdx);
      if (pathPart === './' || pathPart === '../') {
        a.setAttribute('href', pathPart + 'index.html' + queryPart + hashPart);
      } else if (pathPart.indexOf('.html') === -1 && pathPart.indexOf('.txt') === -1 && pathPart.indexOf('.xml') === -1) {
        a.setAttribute('href', pathPart + '.html' + queryPart + hashPart);
      }
    });
  }

  // Desktop Mega Dropdown Toggle
  var megaBtn = document.getElementById('megaMenuBtn');
  var megaPanel = document.getElementById('megaMenuPanel');
  var megaCloseBtn = document.getElementById('megaCloseBtn');

  function setMegaOpen(open) {
    if (!megaBtn || !megaPanel) return;
    megaPanel.classList.toggle('open', open);
    megaBtn.setAttribute('aria-expanded', String(open));
  }

  if (megaBtn && megaPanel) {
    megaBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setMegaOpen(!megaPanel.classList.contains('open'));
    });

    if (megaCloseBtn) {
      megaCloseBtn.addEventListener('click', function () {
        setMegaOpen(false);
      });
    }

    document.addEventListener('click', function (e) {
      if (megaPanel.classList.contains('open') && !megaPanel.contains(e.target) && e.target !== megaBtn) {
        setMegaOpen(false);
      }
    });
  }

  // Mobile Menu & Destinations Accordion
  var mobileBtn = document.getElementById('mobileMenuBtn');
  var mobileDrawer = document.getElementById('mobileDrawer');
  var mobileDestBtn = document.getElementById('mobileDestBtn');
  var mobileDestPanel = document.getElementById('mobileDestPanel');

  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', function () {
      var isOpen = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(isOpen));
    });
    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileDrawer.classList.remove('open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (mobileDestBtn && mobileDestPanel) {
    mobileDestBtn.addEventListener('click', function () {
      var isOpen = mobileDestPanel.classList.toggle('open');
      mobileDestBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Destination Filter Tabs & Search
  var selectedRegion = 'All';
  var searchInput = document.getElementById('destSearchInput');
  var tabButtons = document.querySelectorAll('.tab-btn[data-region]');
  var cards = document.querySelectorAll('.dest-card[data-region]');
  var emptyState = document.getElementById('destEmptyState');
  var emptyQuerySpan = document.getElementById('destEmptyQuery');

  function applyDestinationFilter() {
    var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var visibleCount = 0;

    cards.forEach(function (card) {
      var cardRegion = card.getAttribute('data-region') || '';
      var searchable = (card.getAttribute('data-search') || '').toLowerCase();
      var regionMatch = selectedRegion === 'All' || cardRegion === selectedRegion;
      var queryMatch = !query || searchable.indexOf(query) !== -1;

      if (regionMatch && queryMatch) {
        card.style.display = 'flex';
        visibleCount += 1;
      } else {
        card.style.display = 'none';
      }
    });

    if (emptyState) {
      if (visibleCount === 0) {
        if (emptyQuerySpan) emptyQuerySpan.textContent = searchInput ? searchInput.value : '';
        emptyState.classList.add('visible');
      } else {
        emptyState.classList.remove('visible');
      }
    }
  }

  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectedRegion = btn.getAttribute('data-region') || 'All';
      tabButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      applyDestinationFilter();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyDestinationFilter);
  }

  // FAQ Accordion
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var trigger = item.querySelector('.faq-trigger');
    var chevron = item.querySelector('.faq-chevron');
    if (!trigger) return;
    trigger.addEventListener('click', function () {
      var isOpen = item.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
      if (chevron) chevron.textContent = isOpen ? '−' : '+';
    });
  });

  // Paid plan click mail redirect helper
  document.querySelectorAll('[data-paid-plan]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var planKey = btn.getAttribute('data-paid-plan');
      var subject =
        planKey === 'monthly'
          ? 'Plan Request: Monthly Plan (₹2,000/month) - Super Travel Agency CRM'
          : 'Plan Request: Yearly Plan (₹6,000/year) - Super Travel Agency CRM';
      var body =
        planKey === 'monthly'
          ? 'Hello Super Tourist Place Team,\n\nI want to activate the Monthly Plan (₹2,000/month).\n\nAgency Name: \nContact Number: \nCity: \n\nPlease share activation details.'
          : 'Hello Super Tourist Place Team,\n\nI want to activate the Yearly Plan (₹6,000/year Only).\n\nAgency Name: \nContact Number: \nCity: \n\nPlease share activation details.';
      var mail = document.createElement('a');
      mail.href =
        'mailto:supertouristplace@gmail.com?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body);
      mail.click();
    });
  });

  // Standalone Contact & Plan Activation Page Logic
  var contactForm = document.getElementById('contactPlanForm');
  if (contactForm) {
    var PLAN_INFO = {
      monthly: {
        label: 'Monthly Plan — ₹2,000 / month',
        summary: 'Full CRM access with flexible monthly subscription',
      },
      yearly: {
        label: 'Yearly Plan — ₹6,000 / year Only (Best Value)',
        summary: 'Full 12 months CRM access + priority onboarding (Save ₹18,000/yr)',
      },
      trial: {
        label: '1-Month Free Trial / General CRM Inquiry',
        summary: 'Start 30-day free trial or ask onboarding questions',
      },
    };

    var params = new URLSearchParams(window.location.search || '');
    var qPlan = params.get('plan');
    var activePlan = qPlan === 'monthly' || qPlan === 'yearly' || qPlan === 'trial' ? qPlan : 'yearly';

    var planButtons = document.querySelectorAll('[data-plan-choice]');
    var planTitleEl = document.getElementById('selectedPlanTitle');
    var planSummaryEl = document.getElementById('selectedPlanSummary');
    var gmailBtn = document.getElementById('gmailComposeBtn');
    var agencyInput = document.getElementById('contactAgency');
    var nameInput = document.getElementById('contactName');
    var phoneInput = document.getElementById('contactPhone');
    var cityInput = document.getElementById('contactCity');
    var notesInput = document.getElementById('contactNotes');
    var copyBtn = document.getElementById('copyEmailBtn');

    function buildMailLinks() {
      var meta = PLAN_INFO[activePlan] || PLAN_INFO.yearly;
      var ag = agencyInput && agencyInput.value.trim() ? agencyInput.value.trim() : '[Please enter your agency name]';
      var nm = nameInput && nameInput.value.trim() ? nameInput.value.trim() : '[Please enter your name]';
      var ph = phoneInput && phoneInput.value.trim() ? phoneInput.value.trim() : '[Please enter WhatsApp number]';
      var ct = cityInput && cityInput.value.trim() ? cityInput.value.trim() : '[Please enter your city]';
      var nt = notesInput && notesInput.value.trim() ? notesInput.value.trim() : '';

      var subject = 'Plan Request: ' + meta.label + ' — ' + (agencyInput && agencyInput.value.trim() ? agencyInput.value.trim() : 'Indian Travel Agency');
      var body =
        'Hello Super Tourist Place Team (Tafazzul Aman),\n\n' +
        'I would like to request / activate the following CRM plan:\n' +
        'Selected Plan: ' + meta.label + '\n\n' +
        'Agency / Company Name: ' + ag + '\n' +
        'Your Full Name: ' + nm + '\n' +
        'Mobile / WhatsApp Number: ' + ph + '\n' +
        'City / State: ' + ct + '\n' +
        (nt ? 'Notes / Questions: ' + nt + '\n' : '') +
        '\nPlease share activation / next steps.\nThank you!';

      var mailtoHref =
        'mailto:supertouristplace@gmail.com?subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body);
      var gmailHref =
        'https://mail.google.com/mail/?view=cm&fs=1&to=' +
        encodeURIComponent('supertouristplace@gmail.com') +
        '&su=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body);

      if (gmailBtn) gmailBtn.setAttribute('href', gmailHref);
      return mailtoHref;
    }

    function syncPlanUI() {
      var meta = PLAN_INFO[activePlan] || PLAN_INFO.yearly;
      planButtons.forEach(function (b) {
        var isActive = b.getAttribute('data-plan-choice') === activePlan;
        b.classList.toggle('active', isActive);
      });
      if (planTitleEl) planTitleEl.textContent = meta.label;
      if (planSummaryEl) planSummaryEl.textContent = meta.summary;
      buildMailLinks();
    }

    planButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        activePlan = b.getAttribute('data-plan-choice') || 'yearly';
        syncPlanUI();
      });
    });

    [agencyInput, nameInput, phoneInput, cityInput, notesInput].forEach(function (inp) {
      if (inp) inp.addEventListener('input', buildMailLinks);
    });

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      window.location.href = buildMailLinks();
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('supertouristplace@gmail.com').then(function () {
            copyBtn.textContent = 'Copied';
            setTimeout(function () {
              copyBtn.textContent = 'Copy';
            }, 2200);
          });
        }
      });
    }

    syncPlanUI();
  }
})();
