(function () {
  const form = document.getElementById("client-intake-form");
  if (!form) return;

  const { CONTACT_EMAIL, CONTACT_METHODS, normalizePreferredContact, syncNextArrowButton } = window.MarchandShared;
  const { validateValue, setFieldError, clearFieldError } = window.MarchandValidation;

  const FIELD_RULES = {
    "client-name": {
      type: "name",
      required: true,
      allowDigits: false,
      requiredMessage: "Please enter your name.",
    },
    "client-phone": {
      type: "phone",
      required: true,
      requiredMessage: "Please enter your phone number.",
    },
    "client-email": {
      type: "email",
      required: true,
      requiredMessage: "Please enter your email address.",
    },
    "preferred-contact": {
      type: "select",
      required: true,
      allowed: CONTACT_METHODS,
      requiredMessage: "Please choose a preferred contact method.",
    },
    "client-age": {
      type: "integer",
      min: 0,
      max: 150,
      required: true,
      requiredMessage: "Enter your age (a whole number between 0 and 150).",
      rangeMessage: "Expected a whole number between 0 and 150.",
    },
    "personal-income": {
      type: "currency",
      min: 0,
      required: true,
      requiredMessage: "Enter your annual personal income (0 or more).",
    },
    "partner-name": {
      type: "name",
      required: true,
      allowDigits: false,
      requiredMessage: "Please enter your spouse's name.",
    },
    "partner-age": {
      type: "integer",
      min: 0,
      max: 150,
      required: true,
      requiredMessage: "Enter your spouse's age (a whole number between 0 and 150).",
      rangeMessage: "Expected a whole number between 0 and 150.",
    },
    "partner-income": {
      type: "currency",
      min: 0,
      required: true,
      requiredMessage: "Enter your spouse's annual income (0 or more).",
    },
    "dependant-count": {
      type: "integer",
      min: 0,
      max: 12,
      required: true,
      requiredMessage: "Enter the number of dependants (0 to 12).",
      rangeMessage: "Expected a whole number between 0 and 12.",
    },
    "debts": { type: "currency", min: 0, required: false },
    "other-debts": { type: "currency", min: 0, required: false },
    "existing-coverage": { type: "currency", min: 0, required: false },
    "existing-ci": { type: "currency", min: 0, required: false },
    "existing-disability": { type: "currency", min: 0, required: false },
    "partner-existing-coverage": { type: "currency", min: 0, required: false },
    "partner-existing-ci": { type: "currency", min: 0, required: false },
    "partner-existing-disability": { type: "currency", min: 0, required: false },
    "retirement-age": {
      type: "integer",
      min: 0,
      max: 150,
      required: true,
      requiredMessage: "Enter a desired retirement age (0 to 150).",
      rangeMessage: "Expected a whole number between 0 and 150.",
    },
    "tfsa-balance": { type: "currency", min: 0, required: false },
    "tfsa-room": { type: "currency", min: 0, required: false },
    "tfsa-contribution-p1": { type: "currency", min: 0, required: false },
    "rrsp-balance": { type: "currency", min: 0, required: false },
    "rrsp-room": { type: "currency", min: 0, required: false },
    "rrsp-contribution-p1": { type: "currency", min: 0, required: false },
    "nonreg-balance": { type: "currency", min: 0, required: false },
    "nonreg-contribution-p1": { type: "currency", min: 0, required: false },
    "partner-tfsa-balance": { type: "currency", min: 0, required: false },
    "partner-tfsa-room": { type: "currency", min: 0, required: false },
    "tfsa-contribution-p2": { type: "currency", min: 0, required: false },
    "partner-rrsp-balance": { type: "currency", min: 0, required: false },
    "partner-rrsp-room": { type: "currency", min: 0, required: false },
    "rrsp-contribution-p2": { type: "currency", min: 0, required: false },
    "partner-nonreg-balance": { type: "currency", min: 0, required: false },
    "nonreg-contribution-p2": { type: "currency", min: 0, required: false },
    "legacy-amount": { type: "currency", min: 0, required: false },
    "real-return": {
      type: "percent",
      min: 0,
      max: 30,
      required: true,
      requiredMessage: "Enter an estimated return rate between 0 and 30.",
    },
    "retirement-return": {
      type: "percent",
      min: 0,
      max: 30,
      required: true,
      requiredMessage: "Enter a retirement return rate between 0 and 30.",
    },
  };

  const DEP_AGE_RULE = {
    type: "integer",
    min: 0,
    max: 150,
    required: true,
    requiredMessage: "Enter this dependant's age (a whole number between 0 and 150).",
    rangeMessage: "Expected a whole number between 0 and 150.",
  };

  function ruleFor(control) {
    if (!control) return null;
    if (control.dataset?.depAge === "true") return DEP_AGE_RULE;
    return FIELD_RULES[control.name] || null;
  }

  function validateControl(control, { showRequired = false } = {}) {
    const rule = ruleFor(control);
    if (!rule) return { valid: true, empty: false, value: control?.value, message: "" };
    const result = validateValue(control.value, rule);
    if (result.empty && !showRequired) {
      clearFieldError(control);
    } else {
      setFieldError(control, result.valid ? "" : result.message);
    }
    return result;
  }

  function isControlValid(control) {
    const rule = ruleFor(control);
    if (!rule) return true;
    return validateValue(control.value, rule).valid;
  }

  const money = (value) => {
    const res = validateValue(value, { type: "currency", min: 0, required: false });
    return res.valid && res.value != null ? res.value : 0;
  };

  const filled = (value) => String(value ?? "").trim() !== "";

  const hasPartner = () => {
    const checked = form.querySelector('input[name="has-partner"]:checked');
    return checked ? checked.value === "yes" : false;
  };

  const householdChosen = () => Boolean(form.querySelector('input[name="has-partner"]:checked'));

  const dependantCount = () => {
    const res = validateValue(form.elements["dependant-count"]?.value, FIELD_RULES["dependant-count"]);
    if (res.empty) return 0;
    return res.valid ? res.value : null;
  };

  // How far the client has walked. Optional money fields unlock on leave, even if blank.
  let cursor = 0;

  const STEP_ORDER = [
    "name",
    "contact",
    "age",
    "income",
    "household",
    "spouse",
    "dependants",
    "debts",
    "coverage-p1",
    "coverage-p2",
    "retirement",
    "accounts-p1",
    "accounts-p2",
    "legacy",
    "returns",
    "submit",
  ];

  function stepEl(name) {
    return form.querySelector(`.intake-step[data-step="${name}"]`);
  }

  function isPartnerStep(name) {
    return stepEl(name)?.dataset.when === "partner";
  }

  function visibleStepNames() {
    return STEP_ORDER.filter((name) => {
      if (isPartnerStep(name) && !hasPartner()) return false;
      return true;
    });
  }

  function syncDependantAges() {
    const wrap = document.getElementById("intake-dependant-ages");
    if (!wrap) return;
    const count = dependantCount();
    // Preserve existing dependant age inputs if the count field currently has an invalid typo.
    if (count === null) return;
    const existing = [...wrap.querySelectorAll("[data-dep-age]")];
    // Only rebuild when the count changes. Replacing inputs on every keystroke
    // steals focus and makes the age fields look unfillable.
    if (existing.length === count) return;
    const previous = existing.map((input) => input.value);
    wrap.replaceChildren();
    for (let index = 0; index < count; index += 1) {
      const label = document.createElement("label");
      label.className = "block text-sm font-medium text-navydeep";
      label.textContent = `Dependant ${index + 1} age`;
      const input = document.createElement("input");
      input.name = `dependant-age-${index}`;
      input.dataset.depAge = "true";
      input.inputMode = "numeric";
      input.className = "mt-2 w-full rounded-sm border border-line bg-white/90 px-3.5 py-3 text-base shadow-sm focus:border-gold focus:outline-none";
      input.value = previous[index] ?? "";
      input.setAttribute("aria-label", `Age of dependant ${index + 1}`);
      label.append(input);
      wrap.append(label);
      if (filled(input.value)) validateControl(input, { showRequired: false });
    }
  }

  function stepRuleControls(step) {
    return [...step.querySelectorAll("input, select, textarea")].filter((el) => (
      !el.disabled
      && el.type !== "hidden"
      && el.name !== "bot-field"
      && Boolean(ruleFor(el))
    ));
  }

  function stepComplete(name) {
    if (name === "household") return householdChosen();
    const el = stepEl(name);
    if (!el) return true;
    const controls = stepRuleControls(el);
    if (!controls.every(isControlValid)) return false;
    if (name === "dependants") {
      const count = dependantCount();
      if (count === null) return false;
      if (count === 0) return true;
      const ages = [...form.querySelectorAll("[data-dep-age]")];
      return ages.length === count && ages.every(isControlValid);
    }
    if (name === "returns") {
      return filled(form.elements["province"]?.value);
    }
    return true;
  }

  function requiredGate(name) {
    return ["name", "contact", "age", "income", "household", "spouse", "dependants", "retirement", "returns"].includes(name);
  }

  function canAdvance(stepName) {
    return stepComplete(stepName);
  }

  function stepControls(step) {
    return [...step.querySelectorAll("input, select, textarea, button")].filter((el) => (
      el.tabIndex !== -1
      && !el.disabled
      && el.type !== "hidden"
      && el.name !== "bot-field"
      && !el.classList.contains("intake-next-arrow")
    ));
  }

  function syncNextArrow() {
    const visible = visibleStepNames();
    const maxIndex = Math.min(cursor, visible.length - 1);
    const frontier = visible[maxIndex];

    const el = frontier ? stepEl(frontier) : null;
    form.querySelectorAll(".intake-next-arrow").forEach((btn) => {
      if (btn.parentElement !== el) btn.remove();
    });

    if (!frontier || frontier === "submit") return;
    if (maxIndex >= visible.length - 1) return;
    if (!el || el.classList.contains("hidden")) return;

    syncNextArrowButton(el, canAdvance(frontier), () => {
      const next = advanceFrom(frontier);
      if (next) focusStep(next);
    });
  }

  function updateVisibility() {
    syncDependantAges();
    const visible = visibleStepNames();
    const maxIndex = Math.min(cursor, visible.length - 1);

    visible.forEach((name, index) => {
      const el = stepEl(name);
      if (!el) return;
      const show = index <= maxIndex;
      el.classList.toggle("hidden", !show);
      el.querySelectorAll("input, select, textarea, button").forEach((control) => {
        if (control.name === "bot-field" || control.classList.contains("intake-next-arrow")) {
          if (control.name === "bot-field") control.tabIndex = -1;
          return;
        }
        if (show) control.removeAttribute("tabindex");
        else control.tabIndex = -1;
      });
    });

    // Hide partner steps entirely when not householded.
    STEP_ORDER.forEach((name) => {
      if (!isPartnerStep(name)) return;
      if (hasPartner()) return;
      const el = stepEl(name);
      if (!el) return;
      el.classList.add("hidden");
      el.querySelectorAll("input, select, textarea, button").forEach((control) => {
        control.tabIndex = -1;
      });
    });

    syncNextArrow();
  }

  function advanceFrom(stepName) {
    const visible = visibleStepNames();
    const index = visible.indexOf(stepName);
    if (index < 0) return null;
    if (!canAdvance(stepName)) return null;
    const nextIndex = index + 1;
    if (nextIndex >= visible.length) return null;
    cursor = Math.max(cursor, nextIndex);
    updateVisibility();
    return visible[nextIndex];
  }

  function firstControl(stepName) {
    const el = stepEl(stepName);
    if (!el || el.classList.contains("hidden")) return null;
    return stepControls(el)[0] || null;
  }

  function selectIfPrefill(control) {
    if (!control || control.tagName !== "INPUT") return;
    if (control.type === "radio" || control.type === "checkbox" || control.type === "hidden") return;
    if (!filled(control.value)) return;
    // Prefill/defaults (returns, retirement age, etc.): highlight so typing replaces.
    try {
      control.select();
    } catch {
      // Some input types do not support select().
    }
  }

  function focusStep(stepName) {
    const control = firstControl(stepName);
    if (!control) return;
    control.focus({ preventScroll: false });
    selectIfPrefill(control);
    control.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function stepFromEventTarget(target) {
    return target?.closest?.(".intake-step")?.dataset?.step || null;
  }

  // Keep honeypot out of the tab order.
  const honeypot = form.querySelector('input[name="bot-field"]');
  if (honeypot) honeypot.tabIndex = -1;

  // Select prefilled values on Tab/keyboard focus, not on mouse click (so click-to-edit still works).
  let pointerFocus = false;
  form.addEventListener("pointerdown", () => { pointerFocus = true; });
  form.addEventListener("focusin", (event) => {
    if (event.target.closest?.(".intake-next-arrow")) {
      pointerFocus = false;
      return;
    }
    const stepName = stepFromEventTarget(event.target);
    if (stepName) {
      const visible = visibleStepNames();
      const index = visible.indexOf(stepName);
      if (index >= 0) cursor = Math.max(cursor, index);
      updateVisibility();
    }
    if (!pointerFocus) selectIfPrefill(event.target);
    pointerFocus = false;
  });

  function syncIqLinks() {
    const params = new URLSearchParams();
    const name = form.elements["client-name"]?.value.trim() || "";
    const phone = form.elements["client-phone"]?.value.trim() || "";
    const email = form.elements["client-email"]?.value.trim() || "";
    const preferred = normalizePreferredContact(form.elements["preferred-contact"]?.value);
    if (name) params.set("name", name);
    if (phone) params.set("client-phone", phone);
    if (email) params.set("client-email", email);
    if (preferred) params.set("preferred-contact", preferred);
    const qs = params.toString();
    const href = qs ? `/investor-questionnaire.html?${qs}` : "/investor-questionnaire.html";
    document.querySelectorAll('a[href^="/investor-questionnaire.html"]').forEach((link) => {
      link.setAttribute("href", href);
    });
  }

  form.addEventListener("input", (event) => {
    const stepName = stepFromEventTarget(event.target);
    if (!stepName) return;
    validateControl(event.target, { showRequired: false });
    if (stepName === "name" || stepName === "contact") syncIqLinks();
    updateVisibility();
  });

  form.addEventListener("focusout", (event) => {
    const stepName = stepFromEventTarget(event.target);
    if (!stepName) return;
    validateControl(event.target, { showRequired: true });
  });

  form.addEventListener("change", (event) => {
    const stepName = stepFromEventTarget(event.target);
    if (!stepName) return;
    validateControl(event.target, { showRequired: true });
    if (stepName === "name" || stepName === "contact") syncIqLinks();
    if (stepName === "household") {
      // Choosing yes/no always opens the next appropriate block.
      const next = advanceFrom(stepName);
      if (next) focusStep(next);
      else updateVisibility();
      return;
    }
    if (stepName === "contact" && event.target.name === "preferred-contact" && stepComplete("contact")) {
      const next = advanceFrom(stepName);
      if (next) focusStep(next);
      else updateVisibility();
      return;
    }
    if (requiredGate(stepName) && stepComplete(stepName) && event.target.tagName === "SELECT") {
      advanceFrom(stepName);
      updateVisibility();
      return;
    }
    updateVisibility();
  });

  form.addEventListener("keydown", (event) => {
    const stepName = stepFromEventTarget(event.target);
    if (!stepName) return;

    const step = stepEl(stepName);
    if (!step) return;

    const controls = stepControls(step);
    const last = controls[controls.length - 1];
    const onNextArrow = event.target.classList?.contains("intake-next-arrow");

    if (event.key === "Enter" && event.target.type !== "submit" && event.target.type !== "button" && event.target.tagName !== "TEXTAREA" && event.target.tagName !== "SELECT") {
      if (stepName === "submit") return;
      event.preventDefault();
      const currentResult = validateControl(event.target, { showRequired: true });
      const index = controls.indexOf(event.target);
      if (currentResult.valid && index >= 0 && index < controls.length - 1 && !canAdvance(stepName)) {
        const nextField = controls[index + 1];
        nextField.focus();
        selectIfPrefill(nextField);
        return;
      }
      if (!canAdvance(stepName)) {
        stepRuleControls(step).forEach((control) => validateControl(control, { showRequired: true }));
        return;
      }
      const next = advanceFrom(stepName);
      if (next) focusStep(next);
      return;
    }

    if (event.key !== "Tab" || event.shiftKey) return;
    if (event.target !== last && !onNextArrow) return;

    // Leaving the last field or the next-arrow: unlock and jump into the next question.
    if (!canAdvance(stepName)) return;

    const next = advanceFrom(stepName);
    if (!next) return;
    const nextControl = firstControl(next);
    if (!nextControl) return;
    event.preventDefault();
    nextControl.focus();
    selectIfPrefill(nextControl);
    nextControl.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  const Profiles = window.MarchandInvestorProfiles;
  const profileSelect = form.elements["investor-profile"];
  const profileNote = document.getElementById("intake-profile-note");
  const defaultProfileNote = profileNote.innerHTML;
  let questionnaireProfile = null;

  function syncProfileNote() {
    const chosen = Profiles.profileByKey(profileSelect.value);
    if (!chosen) {
      profileNote.innerHTML = defaultProfileNote;
      return;
    }
    const parts = [
      `${Profiles.describe(chosen)}.`,
      `Suggested return: ${chosen.saving}% while saving, ${chosen.retirement}% in retirement.`,
    ];
    if (questionnaireProfile && questionnaireProfile !== chosen) {
      const riskier = chosen.level > questionnaireProfile.level;
      parts.push(`Your investor questionnaire result was ${questionnaireProfile.name}${riskier ? ", so this assumes more risk than you said you are comfortable with" : ""}.`);
    }
    profileNote.textContent = parts.join(" ");
  }

  profileSelect.addEventListener("change", () => {
    const chosen = Profiles.profileByKey(profileSelect.value);
    if (chosen) {
      form.elements["real-return"].value = String(chosen.saving);
      form.elements["retirement-return"].value = String(chosen.retirement);
      validateControl(form.elements["real-return"], { showRequired: true });
      validateControl(form.elements["retirement-return"], { showRequired: true });
    }
    syncProfileNote();
  });

  form.elements["real-return"].addEventListener("input", (event) => {
    const res = validateValue(event.target.value, FIELD_RULES["real-return"]);
    if (!res.valid || res.empty) return;
    const matched = Profiles.profileForReturn(res.value);
    if (matched) profileSelect.value = matched.key;
    syncProfileNote();
  });

  const nextStepCard = document.getElementById("intake-iq-card");
  let questionnaireAlreadyDone = false;

  async function incomingParams() {
    const search = new URLSearchParams(window.location.search);
    if (!search.has("in")) return search;
    try {
      return MarchandLink.toParams(await MarchandLink.unpack(search.get("in")));
    } catch {
      return new URLSearchParams();
    }
  }

  async function applyIncoming() {
    const incoming = await incomingParams();
    let iqParams = null;
    try {
      const iqLink = new URL(incoming.get("iq-link") || "");
      if (iqLink.origin === window.location.origin && iqLink.pathname === "/investor-questionnaire.html") {
        document.getElementById("iq-link-field").value = iqLink.href;
        questionnaireAlreadyDone = true;
        nextStepCard?.classList.add("hidden");
        iqParams = iqLink.searchParams.has("iq")
          ? MarchandLink.toParams(await MarchandLink.unpack(iqLink.searchParams.get("iq")))
          : iqLink.searchParams;
      }
    } catch {
      // No questionnaire link to carry forward.
    }

    const incomingName = incoming.get("client-name") || incoming.get("name") || iqParams?.get("name") || iqParams?.get("client-name") || "";
    if (filled(incomingName)) {
      form.elements["client-name"].value = incomingName.trim();
      validateControl(form.elements["client-name"], { showRequired: false });
    }

    const incomingPhone = incoming.get("client-phone") || incoming.get("phone") || iqParams?.get("client-phone") || iqParams?.get("phone") || "";
    if (filled(incomingPhone)) {
      form.elements["client-phone"].value = incomingPhone.trim();
      validateControl(form.elements["client-phone"], { showRequired: false });
    }

    const incomingEmail = incoming.get("client-email") || incoming.get("email") || iqParams?.get("client-email") || iqParams?.get("email") || "";
    if (filled(incomingEmail)) {
      form.elements["client-email"].value = incomingEmail.trim();
      validateControl(form.elements["client-email"], { showRequired: false });
    }

    const incomingPreferred = normalizePreferredContact(
      incoming.get("preferred-contact") || iqParams?.get("preferred-contact")
    );
    if (incomingPreferred) {
      form.elements["preferred-contact"].value = incomingPreferred;
      validateControl(form.elements["preferred-contact"], { showRequired: false });
    }

    questionnaireProfile = Profiles.profileByKey(incoming.get("investor-profile"));
    if (questionnaireProfile) {
      profileSelect.value = questionnaireProfile.key;
      form.elements["real-return"].value = String(questionnaireProfile.saving);
      form.elements["retirement-return"].value = String(questionnaireProfile.retirement);
      syncProfileNote();
    }

    syncIqLinks();

    const visibleOnLoad = visibleStepNames();
    while (
      cursor < visibleOnLoad.length - 1
      && requiredGate(visibleOnLoad[cursor])
      && stepComplete(visibleOnLoad[cursor])
    ) {
      cursor += 1;
    }

    updateVisibility();
    if (cursor > 0) {
      const nextField = firstControl(visibleOnLoad[cursor]);
      if (nextField) nextField.focus();
    }
  }

  updateVisibility();
  applyIncoming();

  const statusEl = document.getElementById("intake-status");
  const successEl = document.getElementById("intake-success");
  const planLinkEl = document.getElementById("intake-plan-link");
  const planLinkField = document.getElementById("plan-link-field");
  const copyBtn = document.getElementById("intake-copy-link");

  function buildPlanParams() {
    const params = new URLSearchParams();
    params.set("planning-mode", "both");
    params.set("client-name", form.elements["client-name"].value.trim());
    params.set("client-phone", form.elements["client-phone"].value.trim());
    params.set("client-email", form.elements["client-email"].value.trim());
    params.set("preferred-contact", form.elements["preferred-contact"].value.trim());
    params.set("client-age", form.elements["client-age"].value.trim());
    params.set("personal-income", form.elements["personal-income"].value.trim());

    const partner = hasPartner();
    params.set("has-partner", partner ? "1" : "0");
    if (partner) {
      params.set("partner-name", form.elements["partner-name"].value.trim());
      params.set("partner-age", form.elements["partner-age"].value.trim());
      params.set("partner-income", form.elements["partner-income"].value.trim());
    }

    const count = dependantCount() ?? 0;
    params.set("dependant-count", String(count));
    [...form.querySelectorAll("[data-dep-age]")].forEach((input, index) => {
      if (index < count && filled(input.value)) params.set(`dependant-age-${index}`, input.value.trim());
    });

    const mapIfFilled = (name, key = name) => {
      const el = form.elements[name];
      if (el && filled(el.value)) params.set(key, el.value.trim());
    };

    mapIfFilled("debts");
    mapIfFilled("other-debts");
    mapIfFilled("existing-coverage");
    mapIfFilled("existing-ci");
    mapIfFilled("existing-disability");
    if (partner) {
      mapIfFilled("partner-existing-coverage");
      mapIfFilled("partner-existing-ci");
      mapIfFilled("partner-existing-disability");
    }
    mapIfFilled("retirement-age");
    mapIfFilled("tfsa-balance");
    mapIfFilled("tfsa-room");
    mapIfFilled("rrsp-balance");
    mapIfFilled("rrsp-room");
    mapIfFilled("nonreg-balance");
    if (partner) {
      mapIfFilled("partner-tfsa-balance");
      mapIfFilled("partner-tfsa-room");
      mapIfFilled("partner-rrsp-balance");
      mapIfFilled("partner-rrsp-room");
      mapIfFilled("partner-nonreg-balance");
    }
    mapIfFilled("investor-profile");
    if (questionnaireProfile) params.set("iq-profile", questionnaireProfile.key);
    mapIfFilled("real-return");
    mapIfFilled("retirement-return");
    mapIfFilled("province");

    const legacyAmount = money(form.elements["legacy-amount"]?.value);
    if (legacyAmount > 0) {
      params.set("leave-legacy", "1");
      params.set("legacy-amount", String(legacyAmount));
    } else {
      params.set("leave-legacy", "0");
    }

    const tfsaMonthly = money(form.elements["tfsa-contribution-p1"]?.value)
      + (partner ? money(form.elements["tfsa-contribution-p2"]?.value) : 0);
    const rrspMonthly = money(form.elements["rrsp-contribution-p1"]?.value)
      + (partner ? money(form.elements["rrsp-contribution-p2"]?.value) : 0);
    const nonregMonthly = money(form.elements["nonreg-contribution-p1"]?.value)
      + (partner ? money(form.elements["nonreg-contribution-p2"]?.value) : 0);
    params.set("tfsa-contribution", String(tfsaMonthly));
    params.set("rrsp-contribution", String(rrspMonthly));
    params.set("nonreg-contribution", String(nonregMonthly));

    return params;
  }

  async function planUrl() {
    const packed = await MarchandLink.pack(Object.fromEntries(buildPlanParams()));
    return `${window.location.origin}/needs-analysis.html?plan=${packed}`;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const visibleSteps = visibleStepNames();
    let firstInvalid = null;
    for (const stepName of visibleSteps) {
      if (stepName === "submit") continue;
      const step = stepEl(stepName);
      if (!step) continue;
      if (stepName === "household" && !householdChosen()) {
        if (!firstInvalid) firstInvalid = step.querySelector('input[name="has-partner"]');
        continue;
      }
      for (const control of stepRuleControls(step)) {
        const res = validateControl(control, { showRequired: true });
        if (!res.valid && !firstInvalid) firstInvalid = control;
      }
    }

    if (firstInvalid || !householdChosen()) {
      cursor = visibleSteps.length - 1;
      updateVisibility();
      statusEl.textContent = "Please fix the highlighted fields before submitting.";
      statusEl.className = "text-[13.5px] text-red-700";
      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    // Make sure the full form is visible for review after submit.
    cursor = visibleStepNames().length - 1;
    updateVisibility();

    const submitBtn = document.getElementById("intake-submit");
    if (submitBtn.disabled) return;
    submitBtn.disabled = true;
    statusEl.textContent = "Submitting…";
    statusEl.className = "text-[13.5px] text-inksoft";

    try {
      const link = await planUrl();
      planLinkField.value = link;
      planLinkEl.href = link;
      // Netlify drops field names that are not in the static form, so the
      // JavaScript-built dependant-age-N inputs travel as one list.
      document.getElementById("dependant-ages-field").value = [...form.querySelectorAll("[data-dep-age]")]
        .map((input, index) => `Dependant ${index + 1}: ${input.value.trim() || "?"}`)
        .join(", ");
      const body = new URLSearchParams(new FormData(form));
      const res = await fetch(window.location.pathname, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!res.ok) throw new Error("Submission failed");
      statusEl.textContent = "Submitted. A copy is on its way to your advisor.";
      statusEl.className = "text-[13.5px] text-green-700";
      successEl.classList.remove("hidden");
    } catch (err) {
      statusEl.textContent = `Something went wrong submitting this. Please email ${CONTACT_EMAIL}, or use the plan link below.`;
      statusEl.className = "text-[13.5px] text-red-700";
      successEl.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
    }
    if (!questionnaireAlreadyDone) nextStepCard?.classList.remove("hidden");
    (nextStepCard && !nextStepCard.classList.contains("hidden") ? nextStepCard : successEl)
      .scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  const copyLabel = document.getElementById("intake-copy-label");
  copyBtn?.addEventListener("click", async () => {
    const link = planLinkEl.href;
    try {
      await navigator.clipboard.writeText(link);
      copyLabel.textContent = "Copied";
      setTimeout(() => { copyLabel.textContent = "Copy plan link"; }, 1600);
    } catch {
      copyLabel.textContent = "Select the link above to copy";
    }
  });
})();
