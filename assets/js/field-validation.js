/* Instant field validation shared by Client Intake and Financial Plan.
   Load before page scripts. Also usable from Node tests via module.exports. */
(function (root) {
  "use strict";

  const MAX_CURRENCY = 1_000_000_000;

  function formatLimit(n) {
    return Number(n).toLocaleString("en-CA");
  }

  /**
   * Parse and validate a whole-number field (ages, counts, years, months).
   * Returns { valid, empty, value, message }.
   */
  function validateInteger(raw, {
    min = 0,
    max = 150,
    required = false,
    requiredMessage = null,
    rangeMessage = null,
    label = "a number",
  } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) {
        return {
          valid: false,
          empty: true,
          value: null,
          message: requiredMessage || `Enter ${label} between ${min} and ${max}.`,
        };
      }
      return { valid: true, empty: true, value: null, message: "" };
    }

    const defaultRange = rangeMessage || `Expected a whole number between ${min} and ${max}.`;

    if (/^[+-]?(?:\d+\.\d+|\.\d+|\d+\.)$/.test(trimmed)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: rangeMessage || `Expected a whole number between ${min} and ${max} (no decimals).`,
      };
    }

    if (!/^[+-]?\d+$/.test(trimmed)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: defaultRange,
      };
    }

    const value = Number(trimmed);
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: defaultRange,
      };
    }

    return { valid: true, empty: false, value, message: "" };
  }

  /**
   * Parse and validate a currency / dollar field (allows optional leading $, commas, decimal).
   * Rejects letters, stray symbols, multiple dots, negative values, and values above max.
   */
  function validateCurrency(raw, {
    min = 0,
    max = MAX_CURRENCY,
    required = false,
    requiredMessage = null,
  } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) {
        return {
          valid: false,
          empty: true,
          value: null,
          message: requiredMessage || "Enter a dollar amount (0 or more).",
        };
      }
      return { valid: true, empty: true, value: null, message: "" };
    }

    // Detect negative numbers cleanly so the user gets a specific message.
    if (/^(?:-\s*\$?|\$\s*-)\s*(?:\d[\d,]*(?:\.\d*)?|\.\d+)$/.test(trimmed) && !/,,|,\./.test(trimmed)) {
      const strippedNeg = trimmed.replace(/[$,\s]/g, "");
      const negNum = Number(strippedNeg);
      if (Number.isFinite(negNum) && negNum < min) {
        return {
          valid: false,
          empty: false,
          value: null,
          message: `Enter a dollar amount of ${formatLimit(min)} or more (cannot be negative).`,
        };
      }
    }

    // Optional leading $, digits with optional commas, optional single decimal point.
    // Must contain at least one digit, no double commas, no comma right before decimal.
    if (!/^\$?\s*(?:\d[\d,]*(?:\.\d*)?|\.\d+)$/.test(trimmed) || /,,|,\./.test(trimmed)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: "Enter a valid dollar amount using numbers only (e.g., 75000 or $75,000).",
      };
    }

    const cleaned = trimmed.replace(/[$,\s]/g, "");
    const value = Number(cleaned);
    if (!Number.isFinite(value)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: "Enter a valid dollar amount using numbers only (e.g., 75000 or $75,000).",
      };
    }

    if (value < min) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: `Enter a dollar amount of ${formatLimit(min)} or more.`,
      };
    }

    if (value > max) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: `Enter a dollar amount of $${formatLimit(max)} or less.`,
      };
    }

    return { valid: true, empty: false, value, message: "" };
  }

  /**
   * Parse and validate a percentage field (e.g. 0 to 100, 0 to 70, 0 to 30).
   */
  function validatePercent(raw, {
    min = 0,
    max = 100,
    required = false,
    requiredMessage = null,
    rangeMessage = null,
  } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) {
        return {
          valid: false,
          empty: true,
          value: null,
          message: requiredMessage || `Enter a number between ${min} and ${max}.`,
        };
      }
      return { valid: true, empty: true, value: null, message: "" };
    }

    if (trimmed.includes("%")) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: `Enter a number between ${min} and ${max} without the % sign.`,
      };
    }

    const defaultRange = rangeMessage || `Expected a number between ${min} and ${max}.`;

    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: defaultRange,
      };
    }

    const value = Number(trimmed);
    if (!Number.isFinite(value) || value < min || value > max) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: defaultRange,
      };
    }

    return { valid: true, empty: false, value, message: "" };
  }

  /**
   * Validate a phone number (digits, spaces, hyphens, parentheses, periods, optional leading +).
   */
  function validatePhone(raw, { required = false, requiredMessage = "Enter a phone number." } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) return { valid: false, empty: true, value: null, message: requiredMessage };
      return { valid: true, empty: true, value: null, message: "" };
    }

    if (!/^[+\d\s().-]+$/.test(trimmed)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: "Enter a valid phone number using digits only (e.g., 780-555-0142).",
      };
    }

    const digits = trimmed.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: "Enter a valid 10-digit phone number (e.g., 780-555-0142).",
      };
    }

    return { valid: true, empty: false, value: trimmed, message: "" };
  }

  /**
   * Validate an email address.
   */
  function validateEmail(raw, { required = false, requiredMessage = "Enter an email address." } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) return { valid: false, empty: true, value: null, message: requiredMessage };
      return { valid: true, empty: true, value: null, message: "" };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      return {
        valid: false,
        empty: false,
        value: null,
        message: "Enter a valid email address (e.g., name@example.com).",
      };
    }

    return { valid: true, empty: false, value: trimmed, message: "" };
  }

  /**
   * Validate a person's name.
   */
  function validateName(raw, {
    required = false,
    allowDigits = false,
    requiredMessage = "Please enter a name.",
  } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) return { valid: false, empty: true, value: null, message: requiredMessage };
      return { valid: true, empty: true, value: null, message: "" };
    }

    if (!allowDigits) {
      if (!/^[\p{L}\p{M}\s'.-]+$/u.test(trimmed) || !/\p{L}/u.test(trimmed)) {
        return {
          valid: false,
          empty: false,
          value: null,
          message: "Enter a valid name using letters only (spaces, hyphens, and apostrophes are allowed).",
        };
      }
    }

    return { valid: true, empty: false, value: trimmed, message: "" };
  }

  /**
   * Validate an ISO date (YYYY-MM-DD).
   */
  function validateDate(raw, { required = false, requiredMessage = "Enter a valid date." } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) return { valid: false, empty: true, value: null, message: requiredMessage };
      return { valid: true, empty: true, value: null, message: "" };
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) {
      return { valid: false, empty: false, value: null, message: "Enter a valid date (YYYY-MM-DD)." };
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const dt = new Date(year, month - 1, day);
    const valid = year >= 1900 && year <= 2100
      && dt.getFullYear() === year
      && dt.getMonth() === month - 1
      && dt.getDate() === day;

    if (!valid) {
      return { valid: false, empty: false, value: null, message: "Enter a valid calendar date." };
    }

    return { valid: true, empty: false, value: trimmed, message: "" };
  }

  /**
   * Validate a select field against allowed values.
   */
  function validateSelect(raw, {
    allowed = null,
    required = false,
    requiredMessage = "Please choose an option.",
  } = {}) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed === "") {
      if (required) return { valid: false, empty: true, value: null, message: requiredMessage };
      return { valid: true, empty: true, value: null, message: "" };
    }
    if (Array.isArray(allowed) && !allowed.includes(trimmed)) {
      return { valid: false, empty: false, value: null, message: requiredMessage };
    }
    return { valid: true, empty: false, value: trimmed, message: "" };
  }

  /**
   * Dispatch validation from a declarative field rule object.
   * Supported types: "integer", "currency", "percent", "phone", "email", "name", "date", "select".
   */
  function validateValue(raw, rule) {
    if (!rule) return { valid: true, empty: String(raw ?? "").trim() === "", value: raw, message: "" };
    switch (rule.type) {
      case "integer":
        return validateInteger(raw, rule);
      case "currency":
        return validateCurrency(raw, rule);
      case "percent":
        return validatePercent(raw, rule);
      case "phone":
        return validatePhone(raw, rule);
      case "email":
        return validateEmail(raw, rule);
      case "name":
        return validateName(raw, rule);
      case "date":
        return validateDate(raw, rule);
      case "select":
        return validateSelect(raw, rule);
      default:
        return { valid: true, empty: String(raw ?? "").trim() === "", value: raw, message: "" };
    }
  }

  // -------------------------------------------------------------------------
  // DOM helpers: red cell styling, inline feedback message, ARIA wiring.
  // -------------------------------------------------------------------------

  function errorAnchorFor(input) {
    const parent = input.parentElement;
    if (!parent) return input;
    // Beside a range slider in a flex row, place the error message below the row.
    if (parent.classList.contains("flex") && parent.querySelector('input[type="range"]')) {
      return parent;
    }
    // Date fit wrapper on needs-analysis.html.
    if (parent.classList.contains("meeting-date-fit")) {
      return parent;
    }
    return input;
  }

  function errorIdFor(input) {
    const base = input.id || input.name || "field";
    return `${base}-validation-error`;
  }

  function findErrorNode(input) {
    const anchor = errorAnchorFor(input);
    const next = anchor.nextElementSibling;
    if (next && next.classList.contains("field-error") && next.dataset.forField === errorIdFor(input)) {
      return next;
    }
    return null;
  }

  function ensureErrorNode(input) {
    let node = findErrorNode(input);
    if (!node) {
      node = document.createElement("span");
      node.className = "field-error";
      node.id = errorIdFor(input);
      node.dataset.forField = node.id;
      node.setAttribute("role", "alert");
      const anchor = errorAnchorFor(input);
      anchor.insertAdjacentElement("afterend", node);
    }
    return node;
  }

  function setDescribedBy(input, errorId, attach) {
    const existing = (input.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter(Boolean)
      .filter((id) => id !== errorId);
    if (attach) existing.push(errorId);
    if (existing.length) input.setAttribute("aria-describedby", existing.join(" "));
    else input.removeAttribute("aria-describedby");
  }

  /**
   * Apply or clear visual error state and textual feedback on an input/select element.
   */
  function setFieldError(input, message) {
    if (!input) return;
    const hasError = Boolean(message);
    input.classList.toggle("field-invalid", hasError);
    if (hasError) {
      input.setAttribute("aria-invalid", "true");
      const node = ensureErrorNode(input);
      node.textContent = message;
      setDescribedBy(input, node.id, true);
    } else {
      input.removeAttribute("aria-invalid");
      const node = findErrorNode(input);
      if (node) {
        setDescribedBy(input, node.id, false);
        node.remove();
      }
    }
  }

  function clearFieldError(input) {
    setFieldError(input, "");
  }

  const api = {
    MAX_CURRENCY,
    validateInteger,
    validateCurrency,
    validatePercent,
    validatePhone,
    validateEmail,
    validateName,
    validateDate,
    validateSelect,
    validateValue,
    setFieldError,
    clearFieldError,
  };

  root.MarchandValidation = api;
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
