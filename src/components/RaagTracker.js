import { DEFAULT_RAAGS } from '../utils/storage.js';

export function renderRaagTracker(state, appCallbacks) {
  const container = document.createElement('div');
  container.className = 'tab-content';

  let showAddForm = false;

  // Compute stats and compile all raags (default + custom)
  function getCompiledRaags() {
    const customList = state.customRaags || [];
    
    // Default raags from state (or default const if not initialized)
    // To allow status editing, the state.checklist (or state itself) stores them
    // Let's assume state has a list or we map status from localStorage
    const compiled = [];

    // Let's ensure default raags have statuses stored in the state,
    // otherwise fallback to DEFAULT_RAAGS defaults.
    const defaultRaagsWithStatus = DEFAULT_RAAGS.map(def => {
      // Find if user updated status in local storage
      const savedRaag = state.logs ? state.customRaags?.find(r => r.id === def.id) : null;
      return {
        ...def,
        status: savedRaag ? savedRaag.status : def.status
      };
    });

    // We can merge them
    // Custom raags have statuses as well
    return [...defaultRaagsWithStatus, ...customList];
  }

  function calculatePracticeTime(raagName) {
    return state.logs
      .filter(log => log.raag === raagName)
      .reduce((sum, log) => sum + log.duration, 0);
  }

  function buildHtml() {
    const raags = getCompiledRaags();

    let addFormHtml = '';
    if (showAddForm) {
      addFormHtml = `
        <div class="card flex-col" style="gap: 16px; border-color: var(--accent-saffron-glow);">
          <h3 style="font-family: var(--font-heading); font-size: 1rem; font-weight: 700; color: var(--accent-saffron);">
            Add Custom Raag
          </h3>
          
          <form id="custom-raag-form">
            <div class="form-group">
              <label for="raag-name">Raag Name</label>
              <input type="text" id="raag-name" class="form-input" placeholder="E.g. Bhairav, Bageshri" required>
            </div>
            
            <div class="form-group">
              <label for="raag-thaat">Thaat</label>
              <input type="text" id="raag-thaat" class="form-input" placeholder="E.g. Bhairav, Kafi" required>
            </div>

            <div class="form-group">
              <label for="raag-aroha">Aroha (Ascending Notes)</label>
              <input type="text" id="raag-aroha" class="form-input" placeholder="E.g. Sa Re(k) Ga Ma Pa Dha(k) Ni Sa'" required>
            </div>

            <div class="form-group">
              <label for="raag-avaroha">Avaroha (Descending Notes)</label>
              <input type="text" id="raag-avaroha" class="form-input" placeholder="E.g. Sa' Ni Dha(k) Pa Ma Re(k) Sa" required>
            </div>

            <div class="form-group">
              <label for="raag-pakad">Pakad (Characteristic Phrase)</label>
              <input type="text" id="raag-pakad" class="form-input" placeholder="E.g. G M(k) d P, M(k) G r S" required>
            </div>

            <div class="form-group">
              <label for="raag-difficulty">Difficulty Level</label>
              <select id="raag-difficulty" class="form-select">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 8px;">
              Add Raag to Tracker
            </button>
          </form>
        </div>
      `;
    }

    return `
      <div class="flex-col" style="gap: 16px;">
        <div class="flex-row justify-between align-center">
          <div class="flex-col" style="gap: 4px;">
            <h2 style="font-family: var(--font-heading); font-size: 1.4rem; font-weight: 800;">Raag Tracker</h2>
            <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4;">
              Monitor your classical singing catalog, Aroha/Avaroha notation, and practice duration.
            </p>
          </div>
          
          <button class="btn btn-primary btn-sm btn-toggle-raag-form">
            ${showAddForm ? 'Cancel' : 'Add Raag'}
          </button>
        </div>

        ${addFormHtml}

        <!-- Raags Grid List -->
        <div class="raag-grid">
          ${raags.map(raag => {
            const minutes = calculatePracticeTime(raag.name);
            const hours = (minutes / 60).toFixed(1);
            
            return `
              <div class="raag-card" data-name="${raag.name}" data-id="${raag.id || ''}">
                <div class="raag-card-header">
                  <div class="raag-name-thaat">
                    <span class="raag-name">${raag.name}</span>
                    <span class="raag-thaat">Thaat: ${raag.thaat}</span>
                  </div>
                  
                  <select class="raag-status-select" data-id="${raag.id || ''}" data-name="${raag.name}">
                    <option value="To Learn" ${raag.status === 'To Learn' ? 'selected' : ''}>To Learn</option>
                    <option value="Practicing" ${raag.status === 'Practicing' ? 'selected' : ''}>Practicing</option>
                    <option value="Mastered" ${raag.status === 'Mastered' ? 'selected' : ''}>Mastered</option>
                  </select>
                </div>
                
                <div class="raag-body">
                  <div class="raag-line">
                    <span class="raag-line-label">Aroha:</span>
                    <span class="raag-line-val">${raag.aroha}</span>
                  </div>
                  <div class="raag-line">
                    <span class="raag-line-label">Avaroha:</span>
                    <span class="raag-line-val">${raag.avaroha}</span>
                  </div>
                  <div class="raag-line">
                    <span class="raag-line-label">Pakad:</span>
                    <span class="raag-line-val" style="color: var(--text-secondary);">${raag.pakad}</span>
                  </div>
                  
                  <div class="raag-practice-time">
                    <span style="font-weight: 500; font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase;">
                      Difficulty: <strong style="color: var(--text-secondary);">${raag.difficulty}</strong>
                    </span>
                    <span style="font-weight: 600; color: var(--accent-saffron);">
                      Practiced: ${hours} hrs (${minutes}m)
                    </span>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function bindEvents() {
    // Toggle Add form button
    const toggleBtn = container.querySelector('.btn-toggle-raag-form');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        showAddForm = !showAddForm;
        container.innerHTML = buildHtml();
        bindEvents();
      });
    }

    // Submit Custom Raag Form
    const rForm = container.querySelector('#custom-raag-form');
    if (rForm) {
      rForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = container.querySelector('#raag-name').value.trim();
        const thaat = container.querySelector('#raag-thaat').value.trim();
        const aroha = container.querySelector('#raag-aroha').value.trim();
        const avaroha = container.querySelector('#raag-avaroha').value.trim();
        const pakad = container.querySelector('#raag-pakad').value.trim();
        const difficulty = container.querySelector('#raag-difficulty').value;

        const newRaag = {
          id: `custom_${Date.now()}`,
          name,
          thaat,
          aroha,
          avaroha,
          pakad,
          difficulty,
          status: "To Learn"
        };

        if (appCallbacks.addCustomRaag) {
          appCallbacks.addCustomRaag(newRaag);
        }

        showAddForm = false;
        container.innerHTML = buildHtml();
        bindEvents();
      });
    }

    // Dropdown Status Change
    container.querySelectorAll('.raag-status-select').forEach(select => {
      select.addEventListener('change', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const name = e.currentTarget.getAttribute('data-name');
        const nextStatus = e.target.value;

        if (appCallbacks.updateRaagStatus) {
          appCallbacks.updateRaagStatus(id, name, nextStatus);
        }
      });
    });
  }

  container.innerHTML = buildHtml();
  bindEvents();

  return container;
}
