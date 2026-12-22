(function () {
  "use strict";

  const ARABIC_DIGITS = {
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
    "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
    "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
    "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9"
  };

  function normalizePhone(raw) {
    return raw
      .replace(/[٠-٩۰-۹]/g, function (d) {
        return ARABIC_DIGITS[d] || d;
      })
      .replace(/[\s\-–—+()]/g, "");
  }

  function isBracketPlaceholder(text) {
    const trimmed = (text || "").trim();
    return trimmed === "" || /^\[[\s\S]*\]$/.test(trimmed);
  }

  function populateSelect(selectEl, items) {
    if (!selectEl || !Array.isArray(items)) return;
    items.forEach(function (item) {
      const option = document.createElement("option");
      option.value = item;
      option.textContent = item;
      selectEl.appendChild(option);
    });
  }

  function setError(inputEl, errorEl, message) {
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      inputEl.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  }

  function buildMessage(values) {
    return [
      "طلب صيانة جديد",
      "الاسم: " + values.name,
      "الموبايل: " + values.phone,
      "المنطقة: " + values.area,
      "الخدمة: " + values.service,
      "المشكلة: " + values.details
    ].join("\n");
  }

  function buildWhatsAppUrl(message) {
    return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(message);
  }

  function init() {
    const areaSelect = document.getElementById("area");
    const serviceSelect = document.getElementById("service");
    const nameInput = document.getElementById("name");
    const phoneInput = document.getElementById("phone");
    const detailsInput = document.getElementById("details");
    const form = document.getElementById("booking-form");
    const heroSection = document.getElementById("hero");
    const bookingSection = document.getElementById("booking");
    const footerSection = document.querySelector(".site-footer");
    const stickyCta = document.getElementById("sticky-cta");
    const feesNote = document.getElementById("fees-note");
    const techLink = document.getElementById("technician-link");

    const copyFallback = document.getElementById("copy-fallback");
    const whatsappNumberEl = document.getElementById("whatsapp-number");
    const whatsappDirectLink = document.getElementById("whatsapp-direct-link");
    const copyBtn = document.getElementById("copy-btn");
    const copyStatus = document.getElementById("copy-status");
    const previewWrap = document.getElementById("message-preview-wrap");
    const previewEl = document.getElementById("message-preview");

    const errors = {
      name: document.getElementById("name-error"),
      phone: document.getElementById("phone-error"),
      area: document.getElementById("area-error"),
      service: document.getElementById("service-error"),
      details: document.getElementById("details-error")
    };

    populateSelect(areaSelect, CONFIG.areas);
    populateSelect(serviceSelect, CONFIG.services);

    if (techLink && CONFIG.technicianForm) {
      techLink.setAttribute("href", CONFIG.technicianForm);
    }

    if (feesNote) {
      if (isBracketPlaceholder(feesNote.textContent)) {
        feesNote.hidden = true;
      } else {
        feesNote.hidden = false;
      }
    }

    // Service preselect
    const serviceLinks = document.querySelectorAll("[data-service]");
    serviceLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        const value = link.getAttribute("data-service");
        if (serviceSelect && value) {
          serviceSelect.value = value;
          setError(serviceSelect, errors.service, "");
        }
      });
    });

    // Sticky mobile button: show ONLY after scrolling past hero and BEFORE booking/footer
    if (stickyCta && bookingSection && "IntersectionObserver" in window) {
      let heroVisible = true;
      let bookingVisible = false;
      let footerVisible = false;

      function syncStickyCta() {
        const shouldHide = heroVisible || bookingVisible || footerVisible;
        if (shouldHide) {
          stickyCta.classList.add("is-hidden");
          stickyCta.setAttribute("aria-hidden", "true");
          stickyCta.setAttribute("tabindex", "-1");
        } else {
          stickyCta.classList.remove("is-hidden");
          stickyCta.removeAttribute("aria-hidden");
          stickyCta.removeAttribute("tabindex");
        }
      }

      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.target === heroSection) heroVisible = entry.isIntersecting;
            if (entry.target === bookingSection) bookingVisible = entry.isIntersecting;
            if (entry.target === footerSection) footerVisible = entry.isIntersecting;
          });
          syncStickyCta();
        },
        { threshold: 0.08 }
      );
      if (heroSection) observer.observe(heroSection);
      observer.observe(bookingSection);
      if (footerSection) observer.observe(footerSection);
      syncStickyCta();
    }

    let lastMessage = "";

    function showCopyFallback(message, waUrl) {
      lastMessage = message;
      if (whatsappNumberEl) {
        whatsappNumberEl.textContent = CONFIG.whatsapp;
      }
      if (whatsappDirectLink && waUrl) {
        whatsappDirectLink.setAttribute("href", waUrl);
      }
      if (copyBtn) {
        copyBtn.textContent = "نسخ الرسالة";
      }
      if (copyStatus) {
        copyStatus.textContent = "";
      }
      if (previewWrap) {
        previewWrap.hidden = true;
      }
      if (previewEl) {
        previewEl.value = message;
      }
      if (copyFallback) {
        copyFallback.hidden = false;
      }
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (!lastMessage) return;

        function showManualPreview() {
          if (previewWrap && previewEl) {
            previewEl.value = lastMessage;
            previewWrap.hidden = false;
            previewEl.focus();
            previewEl.select();
          }
          if (copyStatus) {
            copyStatus.textContent = "تعذر النسخ التلقائي، يمكنك تحديد الرسالة ونسخها يدوياً.";
          }
        }

        function markCopied() {
          copyBtn.textContent = "تم النسخ";
          if (copyStatus) {
            copyStatus.textContent = "تم نسخ الرسالة بنجاح.";
          }
        }

        function fallbackCopy() {
          try {
            const ta = document.createElement("textarea");
            ta.value = lastMessage;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(ta);
            if (ok) {
              markCopied();
              return;
            }
          } catch (e) {}
          showManualPreview();
        }

        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(lastMessage).then(markCopied, fallbackCopy);
        } else {
          fallbackCopy();
        }
      });
    }

    // Clear errors on input/change
    nameInput.addEventListener("input", function () { setError(nameInput, errors.name, ""); });
    phoneInput.addEventListener("input", function () { setError(phoneInput, errors.phone, ""); });
    areaSelect.addEventListener("change", function () { setError(areaSelect, errors.area, ""); });
    serviceSelect.addEventListener("change", function () { setError(serviceSelect, errors.service, ""); });
    detailsInput.addEventListener("input", function () { setError(detailsInput, errors.details, ""); });

    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();

        const name = nameInput.value.trim();
        const phoneNormalized = normalizePhone(phoneInput.value);
        const area = areaSelect.value.trim();
        const service = serviceSelect.value.trim();
        const details = detailsInput.value.trim();

        let firstInvalid = null;

        if (name.length < 2) {
          setError(nameInput, errors.name, "من فضلك أدخل الاسم (حرفين على الأقل).");
          if (!firstInvalid) firstInvalid = nameInput;
        } else {
          setError(nameInput, errors.name, "");
        }

        if (!/^\d{8,15}$/.test(phoneNormalized)) {
          setError(phoneInput, errors.phone, "من فضلك أدخل رقم موبايل صحيح (من 8 إلى 15 رقماً).");
          if (!firstInvalid) firstInvalid = phoneInput;
        } else {
          setError(phoneInput, errors.phone, "");
        }

        if (!area) {
          setError(areaSelect, errors.area, "من فضلك اختر المنطقة.");
          if (!firstInvalid) firstInvalid = areaSelect;
        } else {
          setError(areaSelect, errors.area, "");
        }

        if (!service) {
          setError(serviceSelect, errors.service, "من فضلك اختر نوع الخدمة.");
          if (!firstInvalid) firstInvalid = serviceSelect;
        } else {
          setError(serviceSelect, errors.service, "");
        }

        if (!details) {
          setError(detailsInput, errors.details, "من فضلك اكتب وصف المشكلة.");
          if (!firstInvalid) firstInvalid = detailsInput;
        } else if (details.length > 500) {
          setError(detailsInput, errors.details, "وصف المشكلة يجب ألا يزيد عن 500 حرف.");
          if (!firstInvalid) firstInvalid = detailsInput;
        } else {
          setError(detailsInput, errors.details, "");
        }

        if (firstInvalid) {
          firstInvalid.focus();
          return;
        }

        const message = buildMessage({
          name: name,
          phone: phoneNormalized,
          area: area,
          service: service,
          details: details
        });

        const waUrl = buildWhatsAppUrl(message);
        showCopyFallback(message, waUrl);
        window.open(waUrl, "_blank", "noopener,noreferrer");
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
