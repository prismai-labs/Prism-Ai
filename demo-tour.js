'use strict';

(() => {
  const steps = [
    {
      view: 'Chat',
      title: 'Start with a conversation',
      copy: 'Use Ask to explore an idea, Research to plan what to investigate, Documents to work with your draft, or Create to shape new writing.',
      note: 'Without Ollama, replies are scripted examples. Connect a model in Settings for live responses.'
    },
    {
      view: 'Perspectives',
      title: 'Challenge the first answer',
      copy: 'Choose at least two lenses to build a structured review brief. Analytical, Creative, Practical, and Skeptical prompts help expose assumptions and next steps.',
      note: 'The brief is assembled locally. It is not a set of independent AI agents or verified research.'
    },
    {
      view: 'Projects',
      title: 'Keep the work organized',
      copy: 'Create separate projects for different questions. Each project keeps its conversation, task list, sample source notes, and Markdown draft together.',
      note: 'The sample source cards are fictional. Your project data is saved in this browser.'
    },
    {
      view: 'Settings',
      title: 'Choose how AI runs',
      copy: 'Connect directly to an Ollama server you control, discover installed models, and select the model for the browser workspace.',
      note: 'Prompts go directly to the configured Ollama server. Remote servers require HTTPS and a fresh confirmation.'
    }
  ];

  function init() {
    const header = document.querySelector('.top');
    if (!header || document.getElementById('prismTourStart')) return;

    const trigger = document.createElement('button');
    trigger.id = 'prismTourStart';
    trigger.type = 'button';
    trigger.className = 'prism-tour-trigger';
    trigger.textContent = 'Quick tour';
    trigger.setAttribute('aria-haspopup', 'dialog');
    const badge = document.getElementById('connectionBadge');
    header.insertBefore(trigger, badge || null);

    const dialog = document.createElement('dialog');
    dialog.id = 'prismTourDialog';
    dialog.className = 'prism-tour-dialog';
    dialog.setAttribute('aria-labelledby', 'prismTourTitle');
    dialog.innerHTML = `
      <div class="prism-tour-topline">
        <span class="prism-tour-mark" aria-hidden="true">P</span>
        <span class="prism-tour-kicker">PRISM QUICK TOUR</span>
        <button type="button" class="prism-tour-close" data-tour-close aria-label="Close tour">×</button>
      </div>
      <div class="prism-tour-progress" role="progressbar" aria-label="Tour progress" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="1">
        <span id="prismTourProgress"></span>
      </div>
      <p class="prism-tour-count" id="prismTourCount"></p>
      <h2 id="prismTourTitle"></h2>
      <p class="prism-tour-copy" id="prismTourCopy"></p>
      <div class="prism-tour-note" id="prismTourNote"></div>
      <div class="prism-tour-footer">
        <button type="button" class="prism-tour-skip" data-tour-close>Skip tour</button>
        <div class="prism-tour-actions">
          <button type="button" class="prism-tour-sample" id="prismTourSample" hidden>Try sample conversation</button>
          <button type="button" id="prismTourBack">Back</button>
          <button type="button" class="primary" id="prismTourNext">Next</button>
        </div>
      </div>`;
    document.body.append(dialog);

    let index = 0;
    const close = () => {
      if (dialog.open) dialog.close();
    };
    const showStep = (nextIndex) => {
      index = Math.max(0, Math.min(steps.length - 1, nextIndex));
      const step = steps[index];
      const navButton = document.querySelector(`#nav [data-view="${step.view}"]`);
      if (navButton) navButton.click();
      document.getElementById('prismTourCount').textContent = `STEP ${index + 1} OF ${steps.length}`;
      document.getElementById('prismTourTitle').textContent = step.title;
      document.getElementById('prismTourCopy').textContent = step.copy;
      document.getElementById('prismTourNote').textContent = step.note;
      const progressFill = document.getElementById('prismTourProgress');
      progressFill.className = `prism-tour-progress-fill step-${index + 1}`;
      dialog.querySelector('[role="progressbar"]').setAttribute('aria-valuenow', String(index + 1));
      document.getElementById('prismTourBack').disabled = index === 0;
      document.getElementById('prismTourNext').textContent = index === steps.length - 1 ? 'Finish' : 'Next';
      document.getElementById('prismTourSample').hidden = index !== steps.length - 1;
    };
    const openTour = () => {
      showStep(0);
      if (!dialog.open) dialog.showModal();
    };

    trigger.addEventListener('click', openTour);
    dialog.querySelectorAll('[data-tour-close]').forEach(button => button.addEventListener('click', close));
    document.getElementById('prismTourBack').addEventListener('click', () => showStep(index - 1));
    document.getElementById('prismTourSample').addEventListener('click', () => {
      close();
      const sampleAction = document.createElement('button');
      sampleAction.type = 'button';
      sampleAction.dataset.action = 'sample';
      sampleAction.hidden = true;
      document.body.append(sampleAction);
      sampleAction.click();
      sampleAction.remove();
    });
    document.getElementById('prismTourNext').addEventListener('click', () => {
      if (index === steps.length - 1) close();
      else showStep(index + 1);
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) close();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
