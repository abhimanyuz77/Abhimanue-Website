(function ($) {
  "use strict";

  /*--------------------------------------------------------------
    Offer Countdown Timer (Resets Daily at 5 AM)
  --------------------------------------------------------------*/
  function startOfferCountdown() {
    function pad(n) {
      return n < 10 ? '0' + n : '' + n;
    }

    function updateOfferCountdown() {
      var now = new Date();
      var target = new Date();

      // Set target to 5 AM today
      target.setHours(5, 0, 0, 0);

      // If 5 AM has already passed today, set target to 5 AM tomorrow
      if (now >= target) {
        target.setDate(target.getDate() + 1);
      }

      var timeLeft = target - now;

      var hours = Math.floor(timeLeft / (1000 * 60 * 60));
      var minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      var seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

      var h = pad(hours), m = pad(minutes), s = pad(seconds);

      // Hero timer
      if (document.getElementById('spc-hours')) {
        document.getElementById('spc-hours').textContent = h;
        document.getElementById('spc-minutes').textContent = m;
        document.getElementById('spc-seconds').textContent = s;
      }

      // Pricing timer
      if (document.getElementById('spc-hours-2')) {
        document.getElementById('spc-hours-2').textContent = h;
        document.getElementById('spc-minutes-2').textContent = m;
        document.getElementById('spc-seconds-2').textContent = s;
      }
    }

    updateOfferCountdown();
    setInterval(updateOfferCountdown, 1000);
  }

  /*--------------------------------------------------------------
    Scroll Reveal (Fade Up) — Intersection Observer
  --------------------------------------------------------------*/
  function initScrollReveal() {
    var selectors = [
      '.spc-problem-item',
      '.spc-different-card',
      '.spc-coach-image',
      '.spc-coach-content',
      '.spc-included-card',
      '.spc-audience-item',
      '.spc-learn-item',
      '.spc-process-step',
      '.spc-info-card',
      '.spc-final-cta',
      '.spc-archimedes',
      '.spc-achievement-card',
      '.signup-form-wrapper'
    ];

    var elements = document.querySelectorAll(selectors.join(','));
    if (!elements.length) return;

    // If IntersectionObserver isn't supported, leave everything visible.
    if (!('IntersectionObserver' in window)) return;

    elements.forEach(function (el, i) {
      el.classList.add('spc-reveal');
      el.style.transitionDelay = (i % 4) * 0.08 + 's';
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('spc-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

    elements.forEach(function (el) { observer.observe(el); });
  }

  /*--------------------------------------------------------------
    Screenshots Gallery — arrow buttons scroll one card at a time
  --------------------------------------------------------------*/
  function initGallery() {
    var gallery = document.getElementById('lwaGallery');
    var prev = document.getElementById('lwaGalleryPrev');
    var next = document.getElementById('lwaGalleryNext');
    if (!gallery || !prev || !next) return;

    function step() {
      var card = gallery.querySelector('.lwa-shot');
      return card ? card.offsetWidth + 22 : gallery.clientWidth * 0.8;
    }

    prev.addEventListener('click', function () {
      gallery.scrollBy({ left: -step(), behavior: 'smooth' });
    });
    next.addEventListener('click', function () {
      gallery.scrollBy({ left: step(), behavior: 'smooth' });
    });
  }

  /*--------------------------------------------------------------
    Assessment Popup — shows 25s after the visitor starts scrolling.
    If the demo video is playing at that moment, the popup waits
    until the video ends (or is paused) before appearing.
  --------------------------------------------------------------*/
  function initAssessmentPopup() {
    var popup = document.getElementById('spc-assessment-popup');
    if (!popup) return;

    // Only nudge once per session
    try {
      if (sessionStorage.getItem('spcAssessmentPopupShown')) return;
    } catch (e) { /* storage unavailable — continue anyway */ }

    var shown = false;
    var armed = false;

    // video.js replaces the original <video> tag with its player markup,
    // but a <video> element always remains inside the #demo-video section
    function getDemoVideoEl() {
      return document.querySelector('#demo-video video');
    }

    function isDemoVideoPlaying() {
      var el = getDemoVideoEl();
      return !!(el && !el.paused && !el.ended);
    }

    function openPopup() {
      if (shown) return;
      if (isDemoVideoPlaying()) {
        waitForVideoToEnd();
        return;
      }
      showPopup();
    }

    function showPopup() {
      if (shown) return;
      shown = true;
      popup.classList.add('spc-popup-visible');
      popup.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      try { sessionStorage.setItem('spcAssessmentPopupShown', '1'); } catch (e) {}
      if (window.posthog && typeof window.posthog.capture === 'function') {
        window.posthog.capture('assessment_popup_shown');
      }
      window.removeEventListener('scroll', onScroll);
    }

    function waitForVideoToEnd() {
      var done = false;

      function tryShow() {
        if (done || shown) return;
        if (!isDemoVideoPlaying()) {
          done = true;
          clearInterval(poll);
          showPopup();
        }
      }

      // Safety net in case the ended/pause events are missed
      var poll = setInterval(tryShow, 2500);

      // Nudge the check right after the video finishes so the popup
      // appears promptly instead of on the next poll tick
      var video = getDemoVideoEl();
      if (video) {
        ['ended', 'pause'].forEach(function (evt) {
          video.addEventListener(evt, function () { setTimeout(tryShow, 1000); });
        });
      }
    }

    function closePopup() {
      popup.classList.remove('spc-popup-visible');
      popup.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    function onScroll() {
      if (armed || shown) return;
      if (window.scrollY > 400) {
        armed = true;
        setTimeout(openPopup, 25000);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    document.getElementById('spc-popup-cta').addEventListener('click', function () {
      if (window.posthog && typeof window.posthog.capture === 'function') {
        window.posthog.capture('assessment_popup_cta_click');
      }
    });
    document.getElementById('spc-popup-close').addEventListener('click', closePopup);
    document.getElementById('spc-popup-dismiss').addEventListener('click', closePopup);
    popup.addEventListener('click', function (e) {
      if (e.target === popup) closePopup();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && popup.classList.contains('spc-popup-visible')) closePopup();
    });
  }

  $(document).ready(function () {
    startOfferCountdown();
    initScrollReveal();
    initGallery();
    initAssessmentPopup();

    var form = $('#study-coaching-form');
    if (form.length === 0) return;

    var alertBox = $('#study-coaching-alert');
    var submitBtn = $('#sc-submit');
    var defaultBtnText = submitBtn.html();

    function showAlert(type, message) {
      var alertClass = 'alert-' + type;
      alertBox
        .removeClass('alert-success alert-danger alert-warning')
        .addClass(alertClass)
        .html('<div class="alert ' + alertClass + '">' + message + '</div>')
        .fadeIn();

      if (type === 'success') {
        setTimeout(function () {
          alertBox.fadeOut('slow');
        }, 6000);
      }
    }

    form.on('submit', function (e) {
      e.preventDefault();

      var fullname = $('#sc-fullname').val().trim();
      var email = $('#sc-email').val().trim();
      var phone = $('#sc-phone').val().trim();
      var studentType = $('#sc-student-type').val();
      var challenges = $('#sc-challenges').val();
      var address = $('#sc-address').val().trim();
      var message = $('#sc-message').val().trim();
      var terms = $('#sc-terms').is(':checked');

      var emailRegex = /^([a-zA-Z0-9_.+-])+@(([a-zA-Z0-9-])+\.)+([a-zA-Z0-9]{2,4})+$/;

      if (!fullname || !email || !phone || !studentType || !challenges || !address) {
        showAlert('warning', '<strong>Warning!</strong> Please fill in all required fields.');
        return false;
      }

      if (!emailRegex.test(email)) {
        showAlert('danger', '<strong>Warning!</strong> Please enter a valid email address.');
        return false;
      }

      if (!terms) {
        showAlert('warning', '<strong>Notice!</strong> Please agree to the terms before submitting.');
        return false;
      }

      var conversionId = 'signup-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);

      var formData = {
        fullname: fullname,
        email: email,
        phone: phone,
        student_type: studentType,
        challenges: challenges,
        address: address,
        message: message || 'No additional message',
        timestamp: new Date().toISOString(),
        conversion_id: conversionId
      };

      submitBtn.prop('disabled', true).html('<span class="button-spinner"></span> Submitting...');

      $.ajax({
        type: "POST",
        url: "/api/study-coaching-signup",
        data: formData,
        dataType: 'json',
        success: function (response) {
          if (response.success) {
            // Email sent to support — now redirect to Hexagon Know payment page
            if (typeof rdt === 'function') {
              rdt('init', 'a2_jxllfdswuba3', { email: email, phoneNumber: phone });
              rdt('track', 'SignUp', { conversionId: conversionId });
            }
            showAlert('success', '<strong>Success!</strong> Your details have been submitted. Redirecting to our secure payment page...');

            var paymentParams = new URLSearchParams({
              name: fullname,
              email: email,
              redirect_url: window.location.origin + '/study-coaching-thank-you.html'
            });

            // Only add phone if provided
            var cleanPhone = phone.replace(/\D/g, '');
            if (cleanPhone) {
              paymentParams.append('phone', cleanPhone);
            }

            var paymentUrl = 'https://hexagonknow.com/abhimanue-payment.html?' + paymentParams.toString();

            setTimeout(function () {
              window.location.href = paymentUrl;
            }, 1200);
          } else {
            showAlert('danger', '<strong>Error!</strong> ' + (response.message || 'There was a problem submitting your request. Please try again.'));
            submitBtn.prop('disabled', false).html(defaultBtnText);
          }
        },
        error: function (xhr, status, error) {
          showAlert('danger', '<strong>Error!</strong> There was a problem submitting your request. Please try again later or WhatsApp us directly.');
          console.error("AJAX Error:", status, error);
          submitBtn.prop('disabled', false).html(defaultBtnText);
        }
      });

      return false;
    });

    // Phone number formatting
    $('#sc-phone').on('input', function () {
      var value = $(this).val().replace(/\D/g, '');
      if (value.length > 15) {
        value = value.substring(0, 15);
      }
      $(this).val(value);
    });

    // Form field focus animations
    $('#study-coaching-form .form-control').on('focus', function () {
      $(this).parent().addClass('focused');
    });

    $('#study-coaching-form .form-control').on('blur', function () {
      if (!$(this).val()) {
        $(this).parent().removeClass('focused');
      }
    });
  });

})(jQuery);
