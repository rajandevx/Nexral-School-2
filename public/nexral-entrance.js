/* Nexral entrance UI. Overrides only the pre-login screens rendered by portal-app.js. */
(function () {
  'use strict'

  var ROLE_META = [
    { id: 'teacher', label: 'Teacher', icon: 'graduation-cap' },
    { id: 'student', label: 'Student', icon: 'users-round' },
  ]

  var FEATURES = [
    { icon: 'users-round', label: 'Student<br>Management', title: 'Student Management' },
    { icon: 'calendar-days', label: 'Attendance &amp;<br>Academics', title: 'Attendance & Academics' },
    { icon: 'wallet', label: 'Fees &amp;<br>Payments', title: 'Fees & Payments' },
    { icon: 'megaphone', label: 'Parent<br>Communication', title: 'Parent Communication' },
  ]

  function fallbackEscape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]
    })
  }

  function esc(value) {
    return typeof escapeHtml === 'function' ? escapeHtml(value == null ? '' : value) : fallbackEscape(value)
  }

  function brandName() {
    try {
      return typeof getBrandName === 'function' ? getBrandName() : 'EduSphere'
    } catch (error) {
      return 'EduSphere'
    }
  }

  function shortBrand() {
    var full = brandName()
    return full.replace(/\s+Schoolz?$/i, '').trim() || full
  }

  function brandLogo() {
    try {
      return typeof getBrandLogoUrl === 'function' ? getBrandLogoUrl() : ''
    } catch (error) {
      return ''
    }
  }

  function icon(name, className) {
    return '<i data-lucide="' + name + '"' + (className ? ' class="' + className + '"' : '') + ' aria-hidden="true"></i>'
  }

  function logoHtml(modifier) {
    var src = brandLogo()
    var inner = src
      ? '<img src="' + esc(src) + '" alt="" width="128" height="128" decoding="async" />'
      : '<span class="nx-logo__initial" aria-hidden="true">' + esc(shortBrand().charAt(0).toUpperCase() || 'N') + '</span>'
    return '<span class="nx-logo ' + modifier + '" aria-hidden="true">' + inner + '</span>'
  }

  function isValidRole(role) {
    return role === 'teacher' || role === 'student'
  }

  function currentRole() {
    if (state.loginTab === 'student') {
      state.loginRole = 'student'
    } else if (state.loginRole === 'student' || !isValidRole(state.loginRole)) {
      state.loginRole = 'teacher'
    }
    state.loginTab = state.loginRole === 'student' ? 'student' : 'faculty'
    return state.loginRole
  }

  function roleCopy(role) {
    if (role === 'student') return { label: 'Admission number', placeholder: 'Enter your admission number' }
    return { label: 'Username', placeholder: 'Enter your email or username' }
  }

  function swashSvg() {
    return (
      '<svg class="nx-headline__swash" viewBox="0 0 300 22" preserveAspectRatio="none" focusable="false">' +
      '<defs><linearGradient id="nx-swash-gradient" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#f6b73c" stop-opacity="0" />' +
      '<stop offset="0.46" stop-color="#ffd76a" />' +
      '<stop offset="1" stop-color="#f6b73c" stop-opacity="0" />' +
      '</linearGradient></defs>' +
      '<path d="M6 15C78 4 214 2 294 10" fill="none" stroke="url(#nx-swash-gradient)" stroke-width="4.6" stroke-linecap="round" />' +
      '</svg>'
    )
  }

  function navHtml() {
    return (
      '<header class="nx-nav">' +
      '<button type="button" class="nx-brand" onclick="nxGoTop()" aria-label="' + esc(shortBrand()) + ' home">' +
      logoHtml('nx-logo--nav') +
      '<span class="nx-brand__name">' + esc(shortBrand()) + '</span>' +
      '</button>' +
      '<span class="nx-nav__rule" aria-hidden="true"></span>' +
      '<nav class="nx-nav__links" aria-label="Entrance sections">' +
      '<button type="button" class="nx-nav__link is-active" data-nx-nav="overview" aria-current="page" onclick="nxNav(\'overview\')">Overview</button>' +
      '<button type="button" class="nx-nav__link" data-nx-nav="features" onclick="nxNav(\'features\')">Features</button>' +
      '<div class="nx-solutions">' +
      '<button type="button" class="nx-nav__link" id="nx-solutions-btn" aria-expanded="false" aria-controls="nx-solutions-menu" onclick="nxToggleSolutions(event)">' +
      'Solutions' + icon('chevron-down', 'nx-caret') +
      '</button>' +
      '<div class="nx-solutions__menu" id="nx-solutions-menu" role="menu" aria-labelledby="nx-solutions-btn" hidden>' +
      FEATURES.map(function (feature, index) {
        return '<button type="button" role="menuitem" onclick="nxNav(\'features\', ' + index + ')">' + esc(feature.title) + '</button>'
      }).join('') +
      '</div>' +
      '</div>' +
      '<button type="button" class="nx-nav__link" onclick="nxOpenDialog(\'contact\')">Contact</button>' +
      '</nav>' +
      '<button type="button" class="nx-demo" onclick="nxOpenDialog(\'demo\')" aria-label="Request a Demo">' +
      icon('calendar-days', 'nx-demo__icon') +
      '<span>Request a Demo</span>' +
      '</button>' +
      '</header>'
    )
  }

  function heroHtml() {
    return (
      '<section class="nx-hero" id="nx-overview" aria-labelledby="nx-headline">' +
      '<div class="nx-hero__copy">' +
      '<p class="nx-eyebrow" data-nx-rise="1">' + icon('graduation-cap', 'nx-eyebrow__icon') + '<span>' + esc(shortBrand()) + ' School Management System</span></p>' +
      '<h1 class="nx-headline" id="nx-headline" data-nx-rise="2">' +
      '<span class="nx-headline__line">One Platform.</span>' +
      '<span class="nx-headline__accent">Every School Operation.' + swashSvg() + '</span>' +
      '</h1>' +
      '<p class="nx-lede" data-nx-rise="3">Manage admissions, attendance, academics, fees and communication in one place, for a smarter and more connected school.</p>' +
      '</div>' +
      '<ul class="nx-features" id="nx-features" aria-label="' + esc(shortBrand()) + ' at a glance">' +
      FEATURES.map(function (feature, index) {
        return (
          '<li class="nx-feature" data-nx-rise="' + (index + 3) + '">' +
          '<span class="nx-feature__icon">' + icon(feature.icon) + '</span>' +
          '<span class="nx-feature__label">' + feature.label + '</span>' +
          '</li>'
        )
      }).join('') +
      '</ul>' +
      '<figure class="nx-campus" aria-hidden="true">' +
      '<img src="/entrance-school.webp" alt="" width="1400" height="788" decoding="async" fetchpriority="high" />' +
      '</figure>' +
      '</section>'
    )
  }

  function schoolFieldHtml() {
    var prefill = state.verifiedSchoolId ? esc(state.verifiedSchoolId) : ''
    return (
      '<div class="nx-field">' +
      '<div class="nx-label-row">' +
      '<label class="nx-label" for="entrance-school-id">School / Institute ID</label>' +
      '<button type="button" class="nx-link nx-link--scan" onclick="openQrSimulator()">' + icon('qr-code') + 'Scan QR</button>' +
      '</div>' +
      '<div class="nx-input-wrap">' +
      icon('school', 'nx-input-icon') +
      '<input class="nx-input" id="entrance-school-id" name="schoolId" type="text" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter your School / Institute ID" value="' + prefill + '" aria-describedby="entrance-school-error" />' +
      '</div>' +
      '<p id="entrance-school-error" class="nx-error hidden" role="alert"></p>' +
      '</div>'
    )
  }

  function rolesHtml(activeRole) {
    return (
      '<div class="nx-field">' +
      '<span class="nx-label" id="nx-role-label">Sign in as</span>' +
      '<div class="nx-roles" role="tablist" aria-labelledby="nx-role-label" onkeydown="nxRoleKeydown(event)">' +
      ROLE_META.map(function (role) {
        var active = role.id === activeRole
        return (
          '<button type="button" class="nx-role' + (active ? ' is-active' : '') + '" role="tab" id="nx-role-' + role.id + '" data-nx-role="' + role.id + '"' +
          ' aria-selected="' + (active ? 'true' : 'false') + '" tabindex="' + (active ? '0' : '-1') + '" aria-controls="nx-login-panel"' +
          ' onclick="nxSetRole(\'' + role.id + '\')">' +
          icon(role.icon) + '<span>' + role.label + '</span>' +
          '</button>'
        )
      }).join('') +
      '</div>' +
      '</div>'
    )
  }

  function schoolCardHtml(activeRole, school, needsSchool) {
    var copy = roleCopy(activeRole)
    var schoolChip = school
      ? '<div class="nx-school">' +
        icon('school', 'nx-school__icon') +
        '<span class="nx-school__body">' +
        '<span class="nx-school__name">' + esc(school.name) + '</span>' +
        '<span class="nx-school__code">School ID <span>' + esc(school.id) + '</span></span>' +
        '</span>' +
        '<button type="button" class="nx-school__change" onclick="changeInstitute()">Change</button>' +
        '</div>'
      : ''

    return (
      '<section class="nx-auth" aria-label="School sign in">' +
      '<div class="nx-card" data-nx-rise="2">' +
      '<div class="nx-card__badge">' + logoHtml('nx-logo--badge') + '</div>' +
      '<div class="nx-card__head">' +
      '<h2 class="nx-card__title">Welcome Back</h2>' +
      '<p class="nx-card__sub">Sign in to your school account</p>' +
      '</div>' +
      schoolChip +
      '<form class="nx-form" onsubmit="nxSubmitEntrance(event)" oninput="nxFormInput(event)" novalidate>' +
      (needsSchool ? schoolFieldHtml() : '') +
      rolesHtml(activeRole) +
      '<div class="nx-tabpanel" id="nx-login-panel" role="tabpanel" aria-labelledby="nx-role-' + activeRole + '">' +
      '<div class="nx-field">' +
      '<label class="nx-label" for="school-user-id" id="entrance-user-label">' + copy.label + '</label>' +
      '<div class="nx-input-wrap">' +
      icon('mail', 'nx-input-icon') +
      '<input class="nx-input" id="school-user-id" name="username" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="' + copy.placeholder + '" aria-describedby="login-inline-error" />' +
      '</div>' +
      '</div>' +
      '<div class="nx-field">' +
      '<label class="nx-label" for="school-user-pass">Password</label>' +
      '<div class="nx-input-wrap">' +
      icon('lock', 'nx-input-icon') +
      '<input class="nx-input nx-input--action" id="school-user-pass" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password" aria-describedby="login-inline-error" />' +
      '<button type="button" class="nx-input-action" onclick="toggleLoginPassword(\'school-user-pass\', this)" aria-label="Show password" aria-pressed="false">' + icon('eye') + '</button>' +
      '</div>' +
      '<div class="nx-forgot"><button type="button" class="nx-link" onclick="nxOpenDialog(\'reset\')">Forgot password?</button></div>' +
      '</div>' +
      '<p id="login-inline-error" class="nx-error hidden" role="alert"></p>' +
      '<button type="submit" class="nx-submit" id="entrance-submit">' +
      '<span>Sign In</span>' + icon('arrow-right', 'nx-submit__arrow') +
      '</button>' +
      '</div>' +
      '</form>' +
      '<p class="nx-card__foot">New to <span class="nx-card__foot-brand">' + esc(shortBrand()) + '</span>? Contact your school administrator.</p>' +
      '</div>' +
      '</section>'
    )
  }

  function adminCardHtml() {
    return (
      '<section class="nx-auth" aria-label="Administrator sign in">' +
      '<div class="nx-card" data-nx-rise="2">' +
      '<div class="nx-card__badge">' + logoHtml('nx-logo--badge') + '</div>' +
      '<div class="nx-card__head">' +
      '<span class="nx-card__tag">' + icon('shield-check', 'nx-card__tag-icon') + 'Admin gateway</span>' +
      '<h2 class="nx-card__title">Admin Console</h2>' +
      '<p class="nx-card__sub">Sign in with your ' + esc(shortBrand()) + ' administrator account</p>' +
      '</div>' +
      '<form class="nx-form" onsubmit="handleAdminLogin(event)" oninput="nxFormInput(event)">' +
      '<div class="nx-field">' +
      '<label class="nx-label" for="admin-id-input">Admin ID</label>' +
      '<div class="nx-input-wrap">' +
      icon('shield-check', 'nx-input-icon') +
      '<input class="nx-input" id="admin-id-input" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Enter your admin ID" />' +
      '</div>' +
      '</div>' +
      '<div class="nx-field">' +
      '<label class="nx-label" for="admin-pass-input">Password</label>' +
      '<div class="nx-input-wrap">' +
      icon('lock', 'nx-input-icon') +
      '<input class="nx-input nx-input--action" id="admin-pass-input" type="password" required autocomplete="current-password" placeholder="Enter your password" />' +
      '<button type="button" class="nx-input-action" onclick="toggleLoginPassword(\'admin-pass-input\', this)" aria-label="Show password" aria-pressed="false">' + icon('eye') + '</button>' +
      '</div>' +
      '</div>' +
      '<button type="submit" class="nx-submit">' +
      '<span>Sign In</span>' + icon('arrow-right', 'nx-submit__arrow') +
      '</button>' +
      '</form>' +
      '<p class="nx-card__foot">School user? <button type="button" class="nx-link nx-link--inline" onclick="changeInstitute()">Sign in with your school ID</button></p>' +
      '</div>' +
      '</section>'
    )
  }

  function dialogShellHtml() {
    return (
      '<div class="nx-dialog" id="nx-dialog" hidden>' +
      '<div class="nx-dialog__scrim" onclick="nxCloseDialog()"></div>' +
      '<div class="nx-dialog__panel" id="nx-dialog-panel" role="dialog" aria-modal="true" aria-labelledby="nx-dialog-title" tabindex="-1"></div>' +
      '</div>'
    )
  }

  function backgroundHtml() {
    return (
      '<div class="nx-bg" aria-hidden="true">' +
      '<span class="nx-bg__arc nx-bg__arc--left"></span>' +
      '<span class="nx-bg__arc nx-bg__arc--right"></span>' +
      '<span class="nx-bg__arc nx-bg__arc--glow"></span>' +
      '</div>'
    )
  }

  function renderEntrance(mode, school) {
    var authHtml
    if (mode === 'admin') {
      authHtml = adminCardHtml()
    } else {
      var activeRole = currentRole()
      authHtml = schoolCardHtml(activeRole, school || null, mode === 'verify' || !school)
    }
    return (
      '<div class="nx-entrance" data-nx-screen="' + mode + '">' +
      backgroundHtml() +
      '<div class="nx-shell">' +
      navHtml() +
      '<main class="nx-main">' +
      heroHtml() +
      authHtml +
      '</main>' +
      '</div>' +
      dialogShellHtml() +
      '</div>'
    )
  }

  /* ---------- Field errors & role switching ---------- */

  function showError(element, message) {
    if (!element) return
    element.textContent = message
    element.classList.remove('hidden')
  }

  function hideError(element) {
    if (element) element.classList.add('hidden')
  }

  function nxFormInput(event) {
    var target = event.target
    if (!target || target.tagName !== 'INPUT') return
    target.removeAttribute('aria-invalid')
    if (target.id === 'entrance-school-id') hideError(document.getElementById('entrance-school-error'))
    hideError(document.getElementById('login-inline-error'))
  }

  function nxSetRole(role) {
    if (!isValidRole(role)) return
    state.loginRole = role
    state.loginTab = role === 'student' ? 'student' : 'faculty'
    state.preferredLoginTab = state.loginTab

    var buttons = document.querySelectorAll('.nx-role[data-nx-role]')
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i]
      var active = button.getAttribute('data-nx-role') === role
      button.classList.toggle('is-active', active)
      button.setAttribute('aria-selected', active ? 'true' : 'false')
      button.tabIndex = active ? 0 : -1
    }

    var panel = document.getElementById('nx-login-panel')
    if (panel) panel.setAttribute('aria-labelledby', 'nx-role-' + role)

    var copy = roleCopy(role)
    var label = document.getElementById('entrance-user-label')
    var input = document.getElementById('school-user-id')
    if (label) label.textContent = copy.label
    if (input) {
      input.placeholder = copy.placeholder
      input.removeAttribute('aria-invalid')
    }
    hideError(document.getElementById('login-inline-error'))
  }

  function nxRoleKeydown(event) {
    var keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']
    if (keys.indexOf(event.key) === -1) return
    var group = event.currentTarget
    var buttons = Array.prototype.slice.call(group.querySelectorAll('.nx-role[data-nx-role]'))
    var index = buttons.indexOf(document.activeElement)
    if (index === -1) return
    event.preventDefault()
    var next = index
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % buttons.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = buttons.length - 1
    buttons[next].focus()
    nxSetRole(buttons[next].getAttribute('data-nx-role'))
  }

  /* ---------- School sign-in ---------- */

  async function nxSubmitEntrance(event) {
    event.preventDefault()

    var schoolInput = document.getElementById('entrance-school-id')
    var schoolError = document.getElementById('entrance-school-error')
    var loginError = document.getElementById('login-inline-error')
    hideError(schoolError)
    hideError(loginError)
    if (schoolInput) schoolInput.removeAttribute('aria-invalid')
    var userInput = document.getElementById('school-user-id')
    var passInput = document.getElementById('school-user-pass')
    if (userInput) userInput.removeAttribute('aria-invalid')
    if (passInput) passInput.removeAttribute('aria-invalid')

    if (schoolInput) {
      var raw = schoolInput.value.trim()
      if (!raw) {
        schoolInput.setAttribute('aria-invalid', 'true')
        showError(schoolError, 'Enter your School / Institute ID.')
        schoolInput.focus()
        return
      }
      if (raw.toLowerCase() === '@admn') {
        state.verifiedSchoolId = null
        state.screen = 'admin_login'
        render()
        return
      }
      var schools = (state.db && state.db.schools) || []
      var school = null
      for (var i = 0; i < schools.length; i += 1) {
        if (String(schools[i].id).toLowerCase() === raw.toLowerCase()) {
          school = schools[i]
          break
        }
      }
      if (!school) {
        schoolInput.setAttribute('aria-invalid', 'true')
        showError(schoolError, 'No school matches the ID \u201C' + raw + '\u201D. Check it and try again.')
        schoolInput.focus()
        return
      }
      if (school.status !== 'approved') {
        schoolInput.setAttribute('aria-invalid', 'true')
        showError(schoolError, school.name + ' is still awaiting approval. Contact your school administrator.')
        schoolInput.focus()
        return
      }
      state.verifiedSchoolId = school.id
      state.screen = 'school_login'
    }

    var activeRole = currentRole()
    if (!userInput || !userInput.value.trim()) {
      if (userInput) {
        userInput.setAttribute('aria-invalid', 'true')
        userInput.focus()
      }
      showError(loginError, activeRole === 'student' ? 'Enter your admission number.' : 'Enter your username or email.')
      return
    }
    if (!passInput || !passInput.value) {
      if (passInput) {
        passInput.setAttribute('aria-invalid', 'true')
        passInput.focus()
      }
      showError(loginError, 'Enter your password.')
      return
    }
    if (!state.verifiedSchoolId) {
      state.screen = 'verify'
      render()
      return
    }

    var button = document.getElementById('entrance-submit')
    if (button) {
      button.disabled = true
      button.classList.add('is-busy')
      button.setAttribute('aria-busy', 'true')
    }
    try {
      await handleSchoolLogin(event)
    } catch (error) {
      showError(loginError, (error && error.message) || 'Unable to sign in. Please try again.')
    } finally {
      var current = document.getElementById('entrance-submit')
      if (current) {
        current.disabled = false
        current.classList.remove('is-busy')
        current.removeAttribute('aria-busy')
      }
    }
  }

  /* QR selection mirrors the existing flow without the intermediate modal. */
  function nxSimulateQrSelect(schoolId) {
    if (typeof closeModal === 'function') closeModal()
    var openDialog = document.getElementById('nx-dialog')
    if (openDialog && !openDialog.hidden) nxCloseDialog()
    var schools = (state.db && state.db.schools) || []
    var school = null
    for (var i = 0; i < schools.length; i += 1) {
      if (schools[i].id === schoolId && schools[i].status === 'approved') {
        school = schools[i]
        break
      }
    }
    if (!school) {
      if (typeof showToast === 'function') showToast('That institute is not available right now.', 'error')
      return
    }
    state.verifiedSchoolId = school.id
    state.screen = 'school_login'
    render()
    var userInput = document.getElementById('school-user-id')
    if (userInput) userInput.focus()
  }

  /* ---------- Navigation & feature focus ---------- */

  function closeSolutions() {
    var button = document.getElementById('nx-solutions-btn')
    var menu = document.getElementById('nx-solutions-menu')
    if (menu) menu.setAttribute('hidden', '')
    if (button) button.setAttribute('aria-expanded', 'false')
  }

  function nxToggleSolutions(event) {
    if (event) event.stopPropagation()
    var button = document.getElementById('nx-solutions-btn')
    var menu = document.getElementById('nx-solutions-menu')
    if (!button || !menu) return
    var willOpen = menu.hasAttribute('hidden')
    if (willOpen) menu.removeAttribute('hidden')
    else menu.setAttribute('hidden', '')
    button.setAttribute('aria-expanded', willOpen ? 'true' : 'false')
    if (willOpen) {
      var first = menu.querySelector('button')
      if (first) first.focus()
    }
  }

  function nxScrollToId(id) {
    var root = document.querySelector('.nx-entrance')
    var target = document.getElementById(id)
    if (!root || !target) return
    var top = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 16
    try {
      root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    } catch (error) {
      root.scrollTop = Math.max(0, top)
    }
  }

  function nxFeatureFocus(index) {
    var items = document.querySelectorAll('.nx-feature')
    var item = items[index]
    if (!item) return
    var root = document.querySelector('.nx-entrance')
    if (root && root.scrollHeight > root.clientHeight + 4) {
      var top = item.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 110
      try {
        root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
      } catch (error) {
        root.scrollTop = Math.max(0, top)
      }
    }
    item.classList.remove('is-highlight')
    void item.offsetWidth
    item.classList.add('is-highlight')
    window.setTimeout(function () {
      item.classList.remove('is-highlight')
    }, 1500)
  }

  function nxNav(section, featureIndex) {
    closeSolutions()
    if (featureIndex !== undefined && featureIndex !== null && featureIndex !== '') {
      var trigger = document.getElementById('nx-solutions-btn')
      if (trigger) trigger.focus()
      nxFeatureFocus(Number(featureIndex))
      return
    }
    if (section === 'overview') {
      var root = document.querySelector('.nx-entrance')
      if (root) {
        try {
          root.scrollTo({ top: 0, behavior: 'smooth' })
        } catch (error) {
          root.scrollTop = 0
        }
      }
    } else {
      nxScrollToId('nx-features')
    }
    var navButtons = document.querySelectorAll('[data-nx-nav]')
    for (var i = 0; i < navButtons.length; i += 1) {
      var button = navButtons[i]
      var active = button.getAttribute('data-nx-nav') === section
      button.classList.toggle('is-active', active)
      if (active) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
    }
  }

  function nxGoTop() {
    nxNav('overview')
  }

  /* ---------- Dialog ---------- */

  function dialogContent(kind) {
    var brand = esc(shortBrand())
    if (kind === 'demo') {
      return {
        eyebrow: 'Guided walkthrough',
        title: 'See ' + shortBrand() + ' in action',
        body:
          '<p class="nx-dialog__text">A walkthrough shows how ' + brand + ' brings admissions, attendance, academics, fees and parent communication into one place for your school.</p>' +
          '<ul class="nx-dialog__list">' +
          '<li>' + icon('phone', 'nx-dialog__li-icon') + '<span>Ask your school administrator to schedule a walkthrough for your team.</span></li>' +
          '</ul>',
        actions:
          '<button type="button" class="nx-dialog__btn" onclick="nxCloseDialog()">Close</button>',
      }
    }
    if (kind === 'reset') {
      return {
        eyebrow: 'Account help',
        title: 'Reset your password',
        body:
          '<p class="nx-dialog__text">For your school\u2019s security, password resets are handled by your school administrator. Contact the school office and they can issue you a new password right away.</p>',
        actions: '<button type="button" class="nx-dialog__btn nx-dialog__btn--primary" onclick="nxCloseDialog()">Got it</button>',
      }
    }
    return {
      eyebrow: 'We can help',
      title: 'Contact your school administrator',
      body:
        '<p class="nx-dialog__text">Login accounts, school IDs and password resets are managed by your school\u2019s office. Reach out to them for access to ' + brand + '.</p>' +
        '<ul class="nx-dialog__list">' +
        '<li>' + icon('graduation-cap', 'nx-dialog__li-icon') + '<span>Already have your School / Institute ID? Enter it on the sign-in card to continue.</span></li>' +
        '</ul>',
      actions: '<button type="button" class="nx-dialog__btn nx-dialog__btn--primary" onclick="nxCloseDialog()">Got it</button>',
    }
  }

  function presentDialog(panelHtml, initialFocusSelector) {
    var dialog = document.getElementById('nx-dialog')
    var panel = document.getElementById('nx-dialog-panel')
    if (!dialog || !panel) return
    closeSolutions()
    panel.innerHTML = panelHtml
    dialog.__nxReturnFocus = document.activeElement
    dialog.hidden = false
    var root = document.querySelector('.nx-entrance')
    var shell = document.querySelector('.nx-shell')
    if (root) root.classList.add('nx-dialog-open')
    if (shell) shell.setAttribute('inert', '')
    if (typeof refreshLucideIcons === 'function') refreshLucideIcons()
    var target = (initialFocusSelector && panel.querySelector(initialFocusSelector)) || panel.querySelector('.nx-dialog__close')
    if (target && typeof target.focus === 'function') target.focus()
  }

  function nxOpenDialog(kind) {
    var content = dialogContent(kind)
    presentDialog(
      '<button type="button" class="nx-dialog__close" onclick="nxCloseDialog()" aria-label="Close dialog">' + icon('x') + '</button>' +
        '<p class="nx-dialog__eyebrow">' + esc(content.eyebrow) + '</p>' +
        '<h2 class="nx-dialog__title" id="nx-dialog-title">' + esc(content.title) + '</h2>' +
        content.body +
        '<div class="nx-dialog__actions">' + content.actions + '</div>',
      '.nx-dialog__close'
    )
  }

  function nxOpenScan() {
    var schools = ((state.db && state.db.schools) || []).filter(function (school) {
      return school.status === 'approved'
    })
    var list = schools.length
      ? '<div class="nx-dialog__schools">' +
        schools
          .map(function (school) {
            return (
              '<button type="button" class="nx-dialog__school" data-nx-school-id="' + esc(school.id) + '" onclick="nxScanSelect(this.getAttribute(\'data-nx-school-id\'))">' +
              '<span class="nx-dialog__school-icon">' + icon('school') + '</span>' +
              '<span class="nx-dialog__school-body">' +
              '<span class="nx-dialog__school-name">' + esc(school.name) + '</span>' +
              '<span class="nx-dialog__school-code">School ID <span>' + esc(school.id) + '</span></span>' +
              '</span>' +
              icon('chevron-right', 'nx-dialog__school-arrow') +
              '</button>'
            )
          })
          .join('') +
        '</div>'
      : '<p class="nx-dialog__text">No approved schools are available to scan right now. Enter your School / Institute ID instead.</p>'
    presentDialog(
      '<button type="button" class="nx-dialog__close" onclick="nxCloseDialog()" aria-label="Close dialog">' + icon('x') + '</button>' +
        '<p class="nx-dialog__eyebrow">Quick school access</p>' +
        '<h2 class="nx-dialog__title" id="nx-dialog-title">Select your school</h2>' +
        '<p class="nx-dialog__text">Choose an approved school to continue with its School ID.</p>' +
        list +
        '<div class="nx-dialog__actions"><button type="button" class="nx-dialog__btn" onclick="nxCloseDialog()">Cancel</button></div>',
      '.nx-dialog__school'
    )
  }

  function nxScanSelect(schoolId) {
    nxSimulateQrSelect(String(schoolId || ''))
  }

  function nxCloseDialog() {
    var dialog = document.getElementById('nx-dialog')
    if (!dialog || dialog.hidden) return
    dialog.hidden = true
    var panel = document.getElementById('nx-dialog-panel')
    if (panel) panel.innerHTML = ''
    var root = document.querySelector('.nx-entrance')
    var shell = document.querySelector('.nx-shell')
    if (root) root.classList.remove('nx-dialog-open')
    if (shell) shell.removeAttribute('inert')
    var returnFocus = dialog.__nxReturnFocus
    dialog.__nxReturnFocus = null
    if (returnFocus && typeof returnFocus.focus === 'function' && document.contains(returnFocus)) {
      returnFocus.focus()
    }
  }

  function nxGoAdmin() {
    nxCloseDialog()
    state.verifiedSchoolId = null
    state.screen = 'admin_login'
    render()
  }

  document.addEventListener('click', function (event) {
    var menu = document.getElementById('nx-solutions-menu')
    if (!menu || menu.hasAttribute('hidden')) return
    var target = event.target
    if (target && target.closest && !target.closest('.nx-solutions')) closeSolutions()
  })

  document.addEventListener('keydown', function (event) {
    var dialog = document.getElementById('nx-dialog')
    if (!dialog || dialog.hidden) {
      if (event.key === 'Escape') {
        var menu = document.getElementById('nx-solutions-menu')
        if (menu && !menu.hasAttribute('hidden')) {
          closeSolutions()
          var trigger = document.getElementById('nx-solutions-btn')
          if (trigger) trigger.focus()
        }
      }
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      nxCloseDialog()
      return
    }
    if (event.key !== 'Tab') return
    var focusable = dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    if (!focusable.length) return
    var first = focusable[0]
    var last = focusable[focusable.length - 1]
    var active = document.activeElement
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  })

  window.nxFormInput = nxFormInput
  window.nxSetRole = nxSetRole
  window.nxRoleKeydown = nxRoleKeydown
  window.nxSubmitEntrance = nxSubmitEntrance
  window.simulateQrSelect = nxSimulateQrSelect
  window.nxToggleSolutions = nxToggleSolutions
  window.nxNav = nxNav
  window.nxGoTop = nxGoTop
  window.nxOpenDialog = nxOpenDialog
  window.nxCloseDialog = nxCloseDialog
  window.nxGoAdmin = nxGoAdmin
  window.openQrSimulator = nxOpenScan
  window.nxScanSelect = nxScanSelect

  window.renderVerifyScreen = function renderVerifyScreen() {
    return renderEntrance('verify')
  }
  window.renderSchoolLoginScreen = function renderSchoolLoginScreen() {
    var schools = (state.db && state.db.schools) || []
    var school = null
    for (var i = 0; i < schools.length; i += 1) {
      if (schools[i].id === state.verifiedSchoolId) {
        school = schools[i]
        break
      }
    }
    if (!school || school.status !== 'approved') {
      state.screen = 'verify'
      return renderEntrance('verify')
    }
    return renderEntrance('login', school)
  }
  window.renderAdminLoginScreen = function renderAdminLoginScreen() {
    return renderEntrance('admin')
  }

  if (state && !state.booting && ['verify', 'school_login', 'admin_login'].indexOf(state.screen) !== -1) {
    try {
      render()
    } catch (error) {
      console.log('[v0] Entrance render skipped:', error && error.message)
    }
  }
})()
