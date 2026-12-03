import { PROFILE, EXPERIENCE, PROJECTS, SKILLS, ACHIEVEMENTS } from "./data.js";
import { escapeHtml, initLabs } from "./labs.js";

const appState = {
  track: "all",
  projectCategory: "all",
  projectQuery: "",
  resumeTrack: "ai",
  theme: localStorage.getItem("anurag-portfolio-theme") || "dark",
};

const els = {
  heroHeadline: document.getElementById("hero-headline"),
  heroTagline: document.getElementById("hero-tagline"),
  heroKpis: document.getElementById("hero-kpis"),
  expList: document.getElementById("experience-list"),
  courseworkLabel: document.getElementById("coursework-track-label"),
  courseworkChips: document.getElementById("coursework-chips"),
  projectsGrid: document.getElementById("projects-grid"),
  projectCount: document.getElementById("project-count"),
  projectSearch: document.getElementById("project-search"),
  skillsGrid: document.getElementById("skills-grid"),
  achievementsGrid: document.getElementById("achievements-grid"),
  extraProfileLinks: document.getElementById("extra-profile-links"),
  terminalOutput: document.getElementById("terminal-output"),
  terminalForm: document.getElementById("terminal-form"),
  terminalInput: document.getElementById("terminal-input"),
  toast: document.getElementById("toast"),
  themeIcon: document.getElementById("theme-icon"),
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("is-hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("is-hidden"), 2600);
}

function applyTheme(theme) {
  appState.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("anurag-portfolio-theme", theme);
  if (els.themeIcon) {
    els.themeIcon.textContent = theme === "dark" ? "☀" : "☾";
  }
}

function renderHero() {
  const trackData = PROFILE.tracks[appState.track];
  els.heroHeadline.textContent = trackData.headline;
  els.heroTagline.textContent = trackData.tagline;
  els.heroKpis.innerHTML = trackData.kpis
    .map(
      (k) => `
      <div class="kpi-card">
        <div class="kpi-val">${escapeHtml(k.value)}</div>
        <div class="kpi-label">${escapeHtml(k.label)}</div>
        <div class="kpi-detail">${escapeHtml(k.detail)}</div>
      </div>`
    )
    .join("");
}

function renderExperience() {
  const trackData = PROFILE.tracks[appState.track];
  els.courseworkLabel.textContent = trackData.label;
  els.courseworkChips.innerHTML = trackData.coursework
    .map((c) => `<span class="tech-chip">${escapeHtml(c)}</span>`)
    .join("");

  els.expList.innerHTML = EXPERIENCE.map((exp) => {
    const bullets = exp.bullets[appState.track] || exp.bullets.all;
    return `
      <article class="exp-card">
        <div class="exp-top">
          <div>
            <h3>${escapeHtml(exp.role)}</h3>
            <div class="exp-company">${escapeHtml(exp.company)} · ${escapeHtml(exp.location)}</div>
          </div>
          <span class="exp-period">${escapeHtml(exp.period)}</span>
        </div>
        <div class="exp-impact-row">
          ${exp.impactTags.map((t) => `<span class="impact-pill">${escapeHtml(t)}</span>`).join("")}
        </div>
        <ul class="exp-bullets">
          ${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
        </ul>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div class="chip-wrap">
            ${exp.stack.map((s) => `<span class="tech-chip">${escapeHtml(s)}</span>`).join("")}
          </div>
          ${
            exp.repoUrl
              ? `<a href="${escapeHtml(exp.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Related Code Repo ↗</a>`
              : ""
          }
        </div>
      </article>
    `;
  }).join("");
}

function getFilteredProjects() {
  const q = appState.projectQuery.trim().toLowerCase();
  return [...PROJECTS]
    .filter((p) => {
      const catOk = appState.projectCategory === "all" || p.categories.includes(appState.projectCategory);
      if (!catOk) return false;
      if (!q) return true;
      const hay = [p.title, p.subtitle, p.summary, p.headlineMetric, ...p.stack].join(" ").toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => (a.trackPriority[appState.track] || 99) - (b.trackPriority[appState.track] || 99));
}

function renderProjects() {
  const list = getFilteredProjects();
  els.projectCount.textContent = String(list.length);

  if (list.length === 0) {
    els.projectsGrid.innerHTML = `
      <div class="exp-card" style="grid-column:1 / -1;text-align:center;">
        <p style="margin:0 0 10px;color:var(--text-muted);">No matching projects for "${escapeHtml(appState.projectQuery)}".</p>
        <button type="button" id="reset-proj-filter" class="btn btn-secondary btn-sm">Reset Filters</button>
      </div>`;
    document.getElementById("reset-proj-filter")?.addEventListener("click", () => {
      appState.projectCategory = "all";
      appState.projectQuery = "";
      els.projectSearch.value = "";
      document.querySelectorAll(".filter-pill").forEach((b) => b.classList.toggle("is-active", b.dataset.cat === "all"));
      renderProjects();
    });
    return;
  }

  els.projectsGrid.innerHTML = list
    .map(
      (p) => `
      <article class="project-card">
        <div>
          <div class="project-top">
            <span class="project-metric-badge">${escapeHtml(p.headlineMetric)}</span>
            <span class="project-date">${escapeHtml(p.date)}</span>
          </div>
          <h3>${escapeHtml(p.title)}</h3>
          <p class="project-subtitle">${escapeHtml(p.subtitle)}</p>
          <p class="project-summary">${escapeHtml(p.summary)}</p>
          <div class="project-metrics-strip">
            ${p.metrics
              .map(
                (m) => `
                <div class="pm-item">
                  <span>${escapeHtml(m.k)}</span>
                  <strong>${escapeHtml(m.v)}</strong>
                </div>`
              )
              .join("")}
          </div>
          <div class="chip-wrap">
            ${p.stack.slice(0, 6).map((s) => `<span class="tech-chip">${escapeHtml(s)}</span>`).join("")}
          </div>
        </div>

        <div class="project-footer">
          <div class="project-links">
            <a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            ${
              p.demoUrl
                ? `<a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">Live Demo ↗</a>`
                : ""
            }
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-open-project="${escapeHtml(p.id)}">
            Architecture &amp; Specs →
          </button>
        </div>
      </article>
    `
    )
    .join("");

  els.projectsGrid.querySelectorAll("[data-open-project]").forEach((btn) => {
    btn.addEventListener("click", () => openProjectModal(btn.dataset.openProject));
  });
}

function renderSkillsAndAchievements() {
  let groups = [];
  if (appState.track === "ai") {
    groups = SKILLS.ai;
  } else if (appState.track === "sde") {
    groups = SKILLS.sde;
  } else {
    groups = [SKILLS.ai[0], SKILLS.sde[1], SKILLS.ai[2], SKILLS.sde[2], SKILLS.ai[1], SKILLS.sde[3]];
  }

  els.skillsGrid.innerHTML = groups
    .map(
      (g) => `
      <div class="skill-card">
        <h3>${escapeHtml(g.group)}</h3>
        <div class="chip-wrap">
          ${g.items.map((item) => `<span class="tech-chip">${escapeHtml(item)}</span>`).join("")}
        </div>
      </div>`
    )
    .join("");

  els.achievementsGrid.innerHTML = ACHIEVEMENTS.map(
    (a) => `
      <article class="ach-card">
        <div class="ach-metric">${escapeHtml(a.metric)}</div>
        <h4>${escapeHtml(a.title)}</h4>
        <p>${escapeHtml(a.description)}</p>
        ${
          a.link
            ? `<a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer" style="font-size:0.84rem;font-weight:600;">${escapeHtml(a.linkLabel)} ↗</a>`
            : `<span style="font-size:0.8rem;color:var(--text-dim);">${escapeHtml(a.linkLabel)}</span>`
        }
      </article>`
  ).join("");

  const optionalLinks = [];
  if (PROFILE.links.leetcode) {
    optionalLinks.push(`<a href="${escapeHtml(PROFILE.links.leetcode)}" target="_blank" rel="noopener noreferrer">LeetCode ↗</a>`);
  }
  if (PROFILE.links.geeksforgeeks) {
    optionalLinks.push(`<a href="${escapeHtml(PROFILE.links.geeksforgeeks)}" target="_blank" rel="noopener noreferrer">GeeksforGeeks ↗</a>`);
  }
  els.extraProfileLinks.innerHTML = optionalLinks.length
    ? `Coding profiles: ${optionalLinks.join(" · ")}`
    : `Competitive programming: <strong>500+ problems</strong> solved across LeetCode &amp; GeeksforGeeks (C++). Phone: <code>${escapeHtml(PROFILE.phone)}</code>`;
}

// --- Modals ---
function openModal(id) {
  document.getElementById(id)?.classList.remove("is-hidden");
}

function closeModal(id) {
  document.getElementById(id)?.classList.add("is-hidden");
}

function openProjectModal(projectId) {
  const p = PROJECTS.find((item) => item.id === projectId);
  if (!p) return;
  document.getElementById("modal-project-meta").textContent = `${p.date} · ${p.headlineMetric}`;
  document.getElementById("modal-project-title").textContent = p.title;
  document.getElementById("modal-project-body").innerHTML = `
    <p style="margin-top:0;color:var(--text-muted);">${escapeHtml(p.summary)}</p>
    <div class="arch-diagram-box">${escapeHtml(p.architecture)}</div>
    <div class="project-metrics-strip" style="margin-bottom:16px;">
      ${p.metrics
        .map(
          (m) => `
          <div class="pm-item">
            <span>${escapeHtml(m.k)}</span>
            <strong>${escapeHtml(m.v)}</strong>
          </div>`
        )
        .join("")}
    </div>
    <h4 style="margin:0 0 8px;font-family:var(--font-display);">Verified Engineering Highlights</h4>
    <ul class="exp-bullets">
      ${p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
    </ul>
    <div class="chip-wrap" style="margin-bottom:18px;">
      ${p.stack.map((s) => `<span class="tech-chip">${escapeHtml(s)}</span>`).join("")}
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open GitHub Repository ↗</a>
      ${
        p.demoUrl
          ? `<a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Launch Live Demo ↗</a>`
          : ""
      }
    </div>
  `;
  openModal("project-modal");
}

function renderResumeModal() {
  const track = appState.resumeTrack;
  const trackInfo = PROFILE.tracks[track];
  const ddh = EXPERIENCE[0];
  const topProjects = [...PROJECTS]
    .sort((a, b) => a.trackPriority[track] - b.trackPriority[track])
    .slice(0, 3);
  const skillGroups = SKILLS[track];

  document.querySelectorAll("[data-resume-track]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.resumeTrack === track);
  });

  document.getElementById("resume-modal-body").innerHTML = `
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
      <div>
        <strong style="font-size:1.15rem;font-family:var(--font-display);">${escapeHtml(PROFILE.name)}</strong>
        <div style="color:var(--text-muted);font-size:0.84rem;">${escapeHtml(trackInfo.headline)}</div>
      </div>
      <div style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);text-align:right;">
        <div>${escapeHtml(PROFILE.email)} · ${escapeHtml(PROFILE.phone)}</div>
        <div>GitHub: ${escapeHtml(PROFILE.handle)} · IIIT Raichur ('27)</div>
      </div>
    </div>

    <h4>Education</h4>
    <p style="margin:0;"><strong>${escapeHtml(PROFILE.institution)}</strong> — ${escapeHtml(PROFILE.degree)} (${escapeHtml(PROFILE.graduation)})</p>
    <p style="margin:4px 0 0;color:var(--text-muted);font-size:0.84rem;">Relevant Coursework: ${escapeHtml(trackInfo.coursework.join(", "))}</p>

    <h4>Experience</h4>
    <p style="margin:0;"><strong>${escapeHtml(ddh.role)}</strong> | ${escapeHtml(ddh.company)} <span style="float:right;color:var(--text-muted);">${escapeHtml(ddh.period)} · ${escapeHtml(ddh.location)}</span></p>
    <ul class="exp-bullets" style="margin-top:6px;">
      ${ddh.bullets[track].map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
    </ul>

    <h4>Selected Projects (${track === "ai" ? "AI / ML Focus" : "Distributed Systems & SDE Focus"})</h4>
    ${topProjects
      .map(
        (p) => `
        <div style="margin-bottom:10px;">
          <strong>${escapeHtml(p.title)}</strong> <span style="color:var(--accent);font-family:var(--font-mono);font-size:0.78rem;">[${escapeHtml(p.headlineMetric)}]</span>
          <ul class="exp-bullets" style="margin-top:4px;margin-bottom:4px;">
            ${p.highlights.slice(0, 2).map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>`
      )
      .join("")}

    <h4>Technical Skills</h4>
    ${skillGroups
      .map(
        (sg) => `<p style="margin:4px 0;"><strong>${escapeHtml(sg.group)}:</strong> <span style="color:var(--text-muted);">${escapeHtml(sg.items.join(", "))}</span></p>`
      )
      .join("")}

    <h4>Achievements</h4>
    <ul class="exp-bullets" style="margin-bottom:0;">
      <li><strong>Competitive Programming:</strong> Solved 500+ algorithmic problems across LeetCode &amp; GeeksforGeeks (C++).</li>
      <li><strong>From-Scratch ML / Systems:</strong> Verified TensorTonic reverse-mode autograd MLPs &amp; rate-limited Next.js/PostgreSQL/Redis APIs (&lt;50 ms, 3,000+ indexed problems).</li>
    </ul>
  `;
}

// --- Interactive Terminal ---
function appendTerminalLine(text, className = "") {
  const div = document.createElement("div");
  div.className = `term-line ${className}`.trim();
  div.textContent = text;
  els.terminalOutput.appendChild(div);
  els.terminalOutput.scrollTop = els.terminalOutput.scrollHeight;
}

function runTerminalCommand(rawCmd) {
  const cmd = rawCmd.trim();
  if (!cmd) return;
  appendTerminalLine(`anurag@iiitr:~$ ${cmd}`, "term-cmd");
  const lower = cmd.toLowerCase();

  if (lower === "clear") {
    els.terminalOutput.innerHTML = "";
    return;
  }
  if (lower === "help") {
    appendTerminalLine(
      "Commands: whoami | exp | benchmarks | projects --top | skills | contact | track ai | track sde | track all | resume | theme | clear",
      "term-muted"
    );
    return;
  }
  if (lower === "whoami") {
    appendTerminalLine(
      `${PROFILE.name} — ${PROFILE.degree} @ IIIT Raichur (${PROFILE.graduation})\nTrack: ${PROFILE.tracks[appState.track].headline}\nStatus: ${PROFILE.availability}`
    );
    return;
  }
  if (lower === "exp") {
    const ddh = EXPERIENCE[0];
    appendTerminalLine(
      `${ddh.role} @ ${ddh.company} (${ddh.period}, ${ddh.location})\n• Architected 8-phase SSE multi-agent LLM analyzer + Tree-sitter AST gates (15+ repos)\n• Full-jitter exponential backoff: -35% latency, -30% token/API cost, >90% test cov`
    );
    return;
  }
  if (lower === "benchmarks") {
    appendTerminalLine(
      "• Agentic RAG + QLoRA (3B): HotpotQA 0.616 (+0.108) | 2Wiki 0.487 (+0.162)\n• JusBuild Indian Legal: 0.801 micro-F1 | RAG outcome acc 60.8% -> 81.7%\n• Industrial Edge Vision: YOLOv8s 88.56% mAP@50 | INT8 p95 31.3 ms (-35.1%)\n• AWS Orchestrator: 173 tests @ 88.6% coverage | Bandit clean"
    );
    return;
  }
  if (lower.startsWith("projects")) {
    const top = getFilteredProjects().slice(0, 5);
    appendTerminalLine(top.map((p, i) => `${i + 1}. ${p.title} [${p.headlineMetric}]`).join("\n"));
    return;
  }
  if (lower === "skills") {
    const list = appState.track === "sde" ? SKILLS.sde : SKILLS.ai;
    appendTerminalLine(list.map((g) => `${g.group}: ${g.items.slice(0, 6).join(", ")}`).join("\n"));
    return;
  }
  if (lower === "contact") {
    appendTerminalLine(
      `Email: ${PROFILE.email}\nPhone: ${PROFILE.phone}\nGitHub: ${PROFILE.links.github}\nLinkedIn: ${PROFILE.links.linkedin}\nTensorTonic: ${PROFILE.links.tensortonic}`
    );
    return;
  }
  if (lower === "track ai" || lower === "track sde" || lower === "track all") {
    const nextTrack = lower.split(" ")[1];
    setTrack(nextTrack);
    appendTerminalLine(`Switched recruiter lens to: ${PROFILE.tracks[nextTrack].label}`);
    return;
  }
  if (lower === "resume") {
    renderResumeModal();
    openModal("resume-modal");
    appendTerminalLine("Opened Dual-Track Resume modal.");
    return;
  }
  if (lower === "theme") {
    const next = appState.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    appendTerminalLine(`Theme switched to ${next}.`);
    return;
  }

  appendTerminalLine(`Unknown command '${cmd}'. Type 'help' to see available commands.`, "term-muted");
}

function setTrack(track) {
  appState.track = track;
  if (track === "ai" || track === "sde") {
    appState.resumeTrack = track;
  }
  document.querySelectorAll(".role-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.track === track);
  });
  renderHero();
  renderExperience();
  renderProjects();
  renderSkillsAndAchievements();
}

// --- Command Palette ---
function initPalette() {
  const input = document.getElementById("palette-input");
  const resultsEl = document.getElementById("palette-results");

  const actions = [
    { label: "Switch Lens: All Engineering", cat: "Track", run: () => setTrack("all") },
    { label: "Switch Lens: AI / ML Engineer", cat: "Track", run: () => setTrack("ai") },
    { label: "Switch Lens: Software Development Engineer", cat: "Track", run: () => setTrack("sde") },
    { label: "Open Dual-Track Resume Preview", cat: "Action", run: () => { renderResumeModal(); openModal("resume-modal"); } },
    { label: "Toggle Dark / Light Theme", cat: "Action", run: () => applyTheme(appState.theme === "dark" ? "light" : "dark") },
    { label: "Copy Email (anuragsinghmusics@gmail.com)", cat: "Contact", run: () => { navigator.clipboard?.writeText(PROFILE.email); showToast("Email copied to clipboard"); } },
    { label: "Jump to Interactive Engineering Labs", cat: "Section", run: () => { document.getElementById("labs")?.scrollIntoView({ behavior: "smooth" }); } },
    ...PROJECTS.map((p) => ({
      label: `Inspect Project: ${p.title}`,
      cat: p.headlineMetric,
      run: () => openProjectModal(p.id),
    })),
  ];

  function renderPaletteList(query = "") {
    const q = query.trim().toLowerCase();
    const filtered = actions.filter((a) => !q || a.label.toLowerCase().includes(q) || a.cat.toLowerCase().includes(q));
    resultsEl.innerHTML = filtered
      .slice(0, 10)
      .map(
        (item, i) => `
        <li>
          <button type="button" class="palette-item" data-pal-idx="${i}">
            <span>${escapeHtml(item.label)}</span>
            <span class="palette-cat">${escapeHtml(item.cat)}</span>
          </button>
        </li>`
      )
      .join("");

    resultsEl.querySelectorAll("[data-pal-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = filtered[Number(btn.dataset.palIdx)];
        closeModal("palette-modal");
        chosen?.run();
      });
    });
  }

  document.getElementById("open-palette-btn")?.addEventListener("click", () => {
    renderPaletteList("");
    openModal("palette-modal");
    setTimeout(() => input.focus(), 40);
  });

  input?.addEventListener("input", () => renderPaletteList(input.value));

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      renderPaletteList("");
      openModal("palette-modal");
      setTimeout(() => input.focus(), 40);
    } else if (e.key === "Escape") {
      closeModal("project-modal");
      closeModal("resume-modal");
      closeModal("palette-modal");
    }
  });
}

// --- Bootstrap ---
function bootstrap() {
  applyTheme(appState.theme);
  setTrack("all");
  initLabs();
  initPalette();

  document.querySelectorAll(".role-btn").forEach((btn) => {
    btn.addEventListener("click", () => setTrack(btn.dataset.track));
  });

  document.querySelectorAll(".console-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.consoleTab;
      document.querySelectorAll(".console-tab").forEach((t) => {
        const active = t.dataset.consoleTab === target;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      document.getElementById("console-panel-terminal")?.classList.toggle("is-hidden", target !== "terminal");
      document.getElementById("console-panel-telemetry")?.classList.toggle("is-hidden", target !== "telemetry");
    });
  });

  document.querySelectorAll(".cmd-chip").forEach((chip) => {
    chip.addEventListener("click", () => runTerminalCommand(chip.dataset.cmd));
  });

  els.terminalForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    runTerminalCommand(els.terminalInput.value);
    els.terminalInput.value = "";
  });

  // Boot message in terminal
  appendTerminalLine("Anurag Kumar — Interactive Systems Shell v2.6", "term-muted");
  runTerminalCommand("whoami");

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      appState.projectCategory = pill.dataset.cat;
      document.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("is-active", p === pill));
      renderProjects();
    });
  });

  els.projectSearch?.addEventListener("input", (e) => {
    appState.projectQuery = e.target.value;
    renderProjects();
  });

  document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
    applyTheme(appState.theme === "dark" ? "light" : "dark");
  });

  const openResume = () => {
    renderResumeModal();
    openModal("resume-modal");
  };
  document.getElementById("open-resume-btn")?.addEventListener("click", openResume);
  document.getElementById("hero-resume-btn")?.addEventListener("click", openResume);

  document.querySelectorAll("[data-resume-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.resumeTrack = btn.dataset.resumeTrack;
      renderResumeModal();
    });
  });

  document.getElementById("print-resume-btn")?.addEventListener("click", () => window.print());

  document.getElementById("copy-email-btn")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      showToast("Copied anuragsinghmusics@gmail.com");
    } catch {
      showToast("Email: anuragsinghmusics@gmail.com");
    }
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.add("is-hidden");
    });
  });
}

bootstrap();
