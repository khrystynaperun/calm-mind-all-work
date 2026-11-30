(() => {
  const requiredElement = (id) => {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Required thought detective element not found: #${id}`);
    }
    return element;
  };

  const form = requiredElement("thought-detective-form");
  if (!(form instanceof HTMLFormElement)) {
    throw new TypeError("The thought detective form is not an HTML form.");
  }

  const panels = Array.from(form.querySelectorAll("[data-step-panel]"));
  const progress = requiredElement("case-progress");
  const progressFill = requiredElement("case-progress-fill");
  const stepCount = requiredElement("case-step-count");
  const backButton = requiredElement("case-back");
  const nextButton = requiredElement("case-next");
  const finishButton = requiredElement("case-finish");
  const resultSection = requiredElement("case-result");
  const resultTitle = requiredElement("case-result-title");
  const resultList = requiredElement("case-result-list");
  const errorMessage = requiredElement("case-error");
  const copyButton = requiredElement("case-copy");
  const copyStatus = requiredElement("case-copy-status");
  const contextPrompt = requiredElement("case-context-prompt");
  const evidencePrompts = requiredElement("case-evidence-prompts");
  const emotionGuidance = requiredElement("case-emotion-guidance");
  const conviction = requiredElement("case-conviction");
  const convictionValue = requiredElement("case-conviction-value");
  const convictionPrompt = requiredElement("case-conviction-prompt");

  if (panels.length !== 5) {
    throw new Error(`Expected 5 thought detective steps, found ${panels.length}.`);
  }
  if (!(conviction instanceof HTMLInputElement) || !(convictionValue instanceof HTMLOutputElement)) {
    throw new TypeError("The conviction control or its output has an unexpected element type.");
  }

  const caseLabels = {
    mistake: "A mistake or setback",
    criticism: "Criticism",
    conflict: "A conflict or misunderstanding",
    uncertainty: "Uncertainty",
    other: "Something else"
  };
  const emotionLabels = {
    anxiety: "Anxiety",
    sadness: "Sadness",
    anger: "Anger",
    guilt: "Guilt",
    other: ""
  };
  const casePrompts = {
    mistake: [
      "What did not go the way you hoped?",
      "What was within your control, and what was not?"
    ],
    criticism: [
      "What exactly was said, separate from the conclusions you drew?",
      "What other explanations might there be for those words?"
    ],
    conflict: [
      "What do you know for sure about the situation?",
      "What part of the story might you not know yet?"
    ],
    uncertainty: [
      "What is known so far, and what remains unknown?",
      "What small step might bring a little more clarity?"
    ],
    other: [
      "What facts do you notice?",
      "What information might be missing?"
    ]
  };
  const caseIntros = {
    mistake: "Describe what happened, separating the event from any judgment about yourself.",
    criticism: "Recall what was said. You can leave out names and details.",
    conflict: "Describe the situation as you remember it. What you know so far is enough.",
    uncertainty: "What feels uncertain right now? You can start with what you already know.",
    other: "Describe the situation as you remember it. You can leave out names and details."
  };
  const emotionMessages = {
    anxiety: "You can notice anxiety without having to make it go away right now.",
    sadness: "You can acknowledge sadness and give yourself time. You do not need to find a solution right away.",
    anger: "Anger can be a sign that something matters to you. You can explore it without judgment.",
    guilt: "Guilt is a feeling, not a final verdict about who you are.",
    other: "You can notice any feeling without judging it or trying to change it."
  };
  const convictionMessages = {
    low: "What makes this thought seem possible? Is there anything you might not have considered yet?",
    middle: "Which parts of this thought are facts, and which might be assumptions?",
    high: "You do not have to force yourself to doubt the thought. What information might be missing? What would you say to someone you care about?"
  };
  const textFields = [
    { id: "case-situation", label: "Situation" },
    { id: "case-first-thought", label: "First thought" },
    { id: "case-supporting-facts", label: "What seems to support the thought" },
    { id: "case-other-facts", label: "What might point to another side" },
    { id: "case-balanced-view", label: "Another perspective" },
    { id: "case-next-step", label: "A small next step" }
  ];

  let currentStep = 0;
  let summaryText = "";

  const getRoute = () => selectedValue("mode") === "deep"
    ? panels.map((_, index) => index)
    : [0, 1, 4];

  const selectedValue = (name) => {
    const selected = form.querySelector(`input[name="${name}"]:checked`);
    return selected ? selected.value : "";
  };

  const updateGuidance = () => {
    const caseType = selectedValue("caseType") || "other";
    const mode = selectedValue("mode") || "quick";
    const emotion = selectedValue("emotion") || "other";
    const confidence = Number(conviction.value);
    const prompts = casePrompts[caseType] || casePrompts.other;
    const visiblePromptCount = mode === "deep" ? prompts.length : 1;
    const reframeHeading = requiredElement("case-reframe-title");
    const reframeIntro = requiredElement("case-reframe-intro");

    contextPrompt.textContent = caseIntros[caseType] || caseIntros.other;
    reframeHeading.textContent = mode === "deep" ? "Explore another perspective" : "Try another perspective";
    reframeIntro.textContent = mode === "deep"
      ? "You do not have to force a positive outlook. See if you can form a thought that takes more of the situation into account."
      : "Based on the situation and your first thought, see if another explanation might fit too. One sentence is enough.";
    emotionGuidance.textContent = emotionMessages[emotion] || emotionMessages.other;
    convictionPrompt.textContent = confidence <= 2
      ? convictionMessages.low
      : confidence >= 4
        ? convictionMessages.high
        : convictionMessages.middle;
    convictionValue.value = `${conviction.value} out of 5`;
    convictionValue.textContent = `${conviction.value} out of 5`;

    evidencePrompts.replaceChildren();
    prompts.slice(0, visiblePromptCount).forEach((prompt) => {
      const item = document.createElement("li");
      item.textContent = prompt;
      evidencePrompts.append(item);
    });

    updateStep(false);
  };

  const updateStep = (moveFocus) => {
    const route = getRoute();
    currentStep = Math.min(currentStep, route.length - 1);
    const activePanel = route[currentStep];

    panels.forEach((panel, index) => {
      panel.hidden = index !== activePanel;
    });

    const visibleStep = currentStep + 1;
    const isLastStep = currentStep === route.length - 1;
    stepCount.textContent = `Step ${visibleStep} of ${route.length}`;
    progress.setAttribute("aria-valuenow", String(visibleStep));
    progress.setAttribute("aria-valuemax", String(route.length));
    progressFill.style.width = `${(visibleStep / route.length) * 100}%`;
    backButton.disabled = currentStep === 0;
    nextButton.hidden = isLastStep;
    nextButton.classList.toggle("hidden", isLastStep);
    finishButton.hidden = !isLastStep;
    finishButton.classList.toggle("hidden", !isLastStep);

    if (moveFocus) {
      const heading = panels[activePanel].querySelector("h2");
      if (heading instanceof HTMLElement) {
        heading.focus();
      }
    }
  };

  const clearResult = () => {
    if (!resultSection.hidden) {
      resultSection.hidden = true;
      summaryText = "";
      copyStatus.textContent = "";
      errorMessage.textContent = "";
      errorMessage.hidden = true;
    }
  };

  const renderResult = () => {
    const mode = selectedValue("mode") || "quick";
    const caseType = selectedValue("caseType") || "other";
    const entries = [
      { label: "Format", value: mode === "deep" ? "More detail" : "Quick" },
      { label: "Situation", value: caseLabels[caseType] || caseLabels.other }
    ];

    const includedFields = mode === "deep"
      ? textFields
      : textFields.filter(({ id }) => !["case-supporting-facts", "case-other-facts"].includes(id));

    if (mode === "deep") {
      const emotion = selectedValue("emotion") || "other";
      entries.push(
        { label: "Feeling", value: emotionLabels[emotion] || "" },
        { label: "How believable the thought feels", value: `${conviction.value} out of 5` }
      );
    }

    includedFields.forEach((field) => {
      const input = requiredElement(field.id);
      const value = input.value.trim();
      if (value) {
        entries.push({ label: field.label, value });
      }
    });

    resultList.replaceChildren();
    entries.forEach((entry) => {
      if (!entry.value) {
        return;
      }

      const wrapper = document.createElement("div");
      wrapper.className = "border-b border-purple-100 pb-3 last:border-b-0 last:pb-0";

      const label = document.createElement("dt");
      label.className = "text-sm font-semibold text-purple-800";
      label.textContent = entry.label;

      const value = document.createElement("dd");
      value.className = "mt-1 whitespace-pre-wrap leading-7 text-slate-700";
      value.textContent = entry.value;

      wrapper.append(label, value);
      resultList.append(wrapper);
    });

    summaryText = entries
      .filter((entry) => entry.value)
      .map((entry) => `${entry.label}: ${entry.value}`)
      .join("\n\n");

    resultSection.hidden = false;
    copyStatus.textContent = "";
    errorMessage.textContent = "";
    errorMessage.hidden = true;
    resultTitle.focus();
    resultSection.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start"
    });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  form.addEventListener("input", () => {
    clearResult();
    updateGuidance();
  });

  form.addEventListener("change", () => {
    clearResult();
    updateGuidance();
  });

  backButton.addEventListener("click", () => {
    if (currentStep > 0) {
      currentStep -= 1;
      updateStep(true);
    }
  });

  nextButton.addEventListener("click", () => {
    if (currentStep < getRoute().length - 1) {
      currentStep += 1;
      updateStep(true);
    }
  });

  finishButton.addEventListener("click", renderResult);

  copyButton.addEventListener("click", async () => {
    if (!summaryText) {
      errorMessage.textContent = "Create your summary first.";
      errorMessage.hidden = false;
      return;
    }

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      errorMessage.textContent = "Copying is not available in this browser. Select the summary text and copy it manually.";
      errorMessage.hidden = false;
      return;
    }

    try {
      await navigator.clipboard.writeText(summaryText);
      copyStatus.textContent = "Summary copied.";
      errorMessage.textContent = "";
      errorMessage.hidden = true;
    } catch (error) {
      console.error("Could not copy the thought detective summary.", error);
      errorMessage.textContent = "Could not copy the summary. Select the text and copy it manually.";
      errorMessage.hidden = false;
    }
  });

  form.addEventListener("reset", () => {
    window.requestAnimationFrame(() => {
      currentStep = 0;
      summaryText = "";
      resultList.replaceChildren();
      resultSection.hidden = true;
      copyStatus.textContent = "";
      errorMessage.textContent = "";
      errorMessage.hidden = true;
      updateGuidance();
      updateStep(false);
    });
  });

  updateGuidance();
  updateStep(false);
})();
