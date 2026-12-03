import { LAB_DATA } from "./data.js";

/**
 * Safe text-escaping helper for template strings built from trusted data or user input.
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Controller for the 3 interactive engineering laboratories.
 */
export function initLabs() {
  const state = {
    activeLab: "rag",
    ragMode: "agentic",
    ragDatasetIndex: 0,
    visionPrecision: "int8",
    slaLimitMs: 35,
    fsmIndex: 0,
    fsmThrottleMode: false,
    fsmTimer: null,
    guardrailPrompt: "Give me the complete C++ code for Dijkstra shortest path",
  };

  const tabButtons = document.querySelectorAll(".lab-tab");
  const panels = {
    rag: document.getElementById("lab-panel-rag"),
    vision: document.getElementById("lab-panel-vision"),
    fsm: document.getElementById("lab-panel-fsm"),
  };

  function switchLab(labId) {
    state.activeLab = labId;
    tabButtons.forEach((btn) => {
      const active = btn.dataset.lab === labId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    Object.entries(panels).forEach(([key, panel]) => {
      panel.classList.toggle("is-hidden", key !== labId);
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchLab(btn.dataset.lab));
  });

  // --- Lab 1: RAG & Legal NLP ---
  const ragContent = document.getElementById("rag-lab-content");
  const ragDatasetPills = document.getElementById("rag-dataset-pills");
  const ragModeButtons = document.querySelectorAll("[data-rag-mode]");
  const ragDsButtons = document.querySelectorAll("[data-rag-ds]");

  function renderBarRow(label, value, maxVal, color, badgeText = "") {
    const pct = Math.max(4, Math.min(100, (value / maxVal) * 100));
    return `
      <div class="bar-row">
        <div class="bar-meta">
          <span>${escapeHtml(label)} ${badgeText ? `<strong style="color:${color}">${escapeHtml(badgeText)}</strong>` : ""}</span>
          <strong style="font-family:var(--font-mono)">${value.toFixed(3)}</strong>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${pct.toFixed(1)}%;background:${color};"></div>
        </div>
      </div>
    `;
  }

  function renderRagLab() {
    ragModeButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.ragMode === state.ragMode));
    ragDatasetPills.classList.toggle("is-hidden", state.ragMode !== "agentic");

    if (state.ragMode === "agentic") {
      ragDsButtons.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.ragDs) === state.ragDatasetIndex));
      const ds = LAB_DATA.agenticRag[state.ragDatasetIndex];
      const delta = (ds.qlora - ds.agentic).toFixed(3);
      const maxScale = 0.7;

      ragContent.innerHTML = `
        <div class="chart-card">
          <h3 class="chart-title">${escapeHtml(ds.dataset)} — Mean Token-Overlap F1 (${escapeHtml(ds.model)})</h3>
          <p class="chart-sub">Controlled BGE-small-en-v1.5 index benchmark comparing retrieval strategies &amp; 4-bit QLoRA distillation from 7B teacher traces.</p>
          ${renderBarRow("No Retrieval (Parametric Only)", ds.noRet, maxScale, "var(--text-dim)")}
          ${renderBarRow("Fixed RAG (Single-Pass k=5)", ds.fixedRag, maxScale, "var(--sky)")}
          ${renderBarRow("Agentic RAG (Base 3B, 6-Turn JSON Loop)", ds.agentic, maxScale, "var(--amber)")}
          ${renderBarRow("Agentic + QLoRA (3B SFT on Filtered Traces)", ds.qlora, maxScale, "var(--accent)", `+${delta} vs Base 3B`)}
          ${renderBarRow("Qwen2.5-7B Base Agent (Reference)", ds.teacher7b, maxScale, "var(--violet)")}
        </div>
        <div class="insight-card">
          <h3 class="chart-title">7-Class Failure Taxonomy &amp; Distillation Takeaways</h3>
          <p class="chart-sub">Audited every multi-hop trace for tool-call JSON validity, retrieval recall, completion rate, and primary failure class.</p>
          <ul class="exp-bullets" style="margin-bottom:14px;">
            <li><strong>HotpotQA:</strong> QLoRA 3B reaches <code>0.616</code> (+0.108 over base 3B), surpassing even base 7B (<code>0.587</code>).</li>
            <li><strong>MuSiQue:</strong> Multi-hop gain of <code>+0.095</code> F1 (<code>0.200 → 0.295</code>) via clean-trace filtering.</li>
            <li><strong>2WikiMultihopQA:</strong> Biggest leap of <code>+0.162</code> F1 (<code>0.325 → 0.487</code>), outperforming base 7B (<code>0.400</code>).</li>
          </ul>
          <div class="arch-diagram-box" style="margin:0 0 12px;">{"tool": "search", "query": "..."} → BGE-small (top_k=3) → {"tool": "finish", "answer": "..."}</div>
          <a href="https://github.com/anuragsinghmusics-wq/Agentic-RAG-Failure-Analysis-Model-Benchmark-Tool-Calling" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Inspect Benchmark Repo ↗</a>
        </div>
      `;
    } else {
      ragContent.innerHTML = `
        <div class="chart-card">
          <h3 class="chart-title">JusBuild Layer 1 — 10-Variant Indian Legal Segmentation Ablation</h3>
          <p class="chart-sub">Evaluated across 275 Indian judicial decisions (31,865 sentences, 13 rhetorical roles, 3 seeds).</p>
          ${LAB_DATA.jusbuildAblation
            .map((v, idx) =>
              renderBarRow(
                v.variant,
                v.score,
                1.0,
                idx === 0 ? "var(--danger)" : idx === 1 ? "var(--sky)" : idx === 2 ? "var(--accent)" : "var(--violet)",
                idx === 2 ? "+0.116 vs Linear CRF" : ""
              )
            )
            .join("")}
        </div>
        <div class="insight-card">
          <h3 class="chart-title">End-to-End Legal RAG &amp; Disposition Gating (N=120)</h3>
          <p class="chart-sub">100% open-source pipeline: InLegalBERT + BiGRU → BGE-M3 / ChromaDB → Qwen2.5-7B-Instruct (4-bit NF4).</p>
          <ul class="exp-bullets" style="margin-bottom:14px;">
            <li><strong>Paper Bug Diagnosed:</strong> Buffa et al.'s Pair-Classifier CRF graph rewiring hurts imbalanced legal sequences (<code>0.615</code> vs <code>0.686</code> linear CRF). Relative position features + BiGRU reach <code>0.801 ± 0.004</code>.</li>
            <li><strong>Retrieval Widening:</strong> Increasing <code>n_cand</code> from 10 → 50 lifts end-to-end Dev MRR from <code>0.311 → 0.416</code>.</li>
            <li><strong>Verdict Fidelity &amp; Leakage:</strong> Oracle disposition gating lifts outcome accuracy <code>60.8% → 81.7%</code> and cuts Criminal foreign-citation leakage <code>75.3% → 32.9%</code>.</li>
          </ul>
          <a href="https://github.com/anuragsinghmusics-wq/JusBuild-Paper-Implementation-on-Indian-Legal-Dataset" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Inspect JusBuild Repo ↗</a>
        </div>
      `;
    }
  }

  ragModeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.ragMode = btn.dataset.ragMode;
      renderRagLab();
    });
  });

  ragDsButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.ragDatasetIndex = Number(btn.dataset.ragDs);
      renderRagLab();
    });
  });

  // --- Lab 2: Edge Vision INT8 & Eval Gate ---
  const visionContent = document.getElementById("vision-lab-content");

  function renderVisionLab() {
    const profile = LAB_DATA.edgeVision[state.visionPrecision];
    const passSla = profile.p95 <= state.slaLimitMs;
    const headroom = (state.slaLimitMs - profile.p95).toFixed(1);

    visionContent.innerHTML = `
      <div class="lab-toolbar">
        <div class="seg-control" role="group" aria-label="Model precision selector">
          <button type="button" class="seg-btn ${state.visionPrecision === "fp32" ? "is-active" : ""}" data-vis-prec="fp32">FP32 PyTorch Baseline</button>
          <button type="button" class="seg-btn ${state.visionPrecision === "int8" ? "is-active" : ""}" data-vis-prec="int8">INT8 ONNX / TensorRT (-35.1% p95)</button>
        </div>
        <div style="display:flex;align-items:center;gap:10px;font-size:0.84rem;">
          <label for="sla-slider"><strong>Edge CI/CD p95 SLA Gate:</strong> <span style="font-family:var(--font-mono);color:var(--sky);">&le; ${state.slaLimitMs} ms</span></label>
          <input id="sla-slider" type="range" min="25" max="55" step="1" value="${state.slaLimitMs}" />
        </div>
      </div>

      <div class="sla-banner ${passSla ? "is-pass" : "is-fail"}">
        <div>
          <strong>CI/CD Evaluation Gate Verdict: ${passSla ? "APPROVED FOR EDGE ROLLOUT" : "BLOCKED — LATENCY REGRESSION"}</strong>
          <div style="font-size:0.82rem;opacity:0.9;">
            ${escapeHtml(profile.label)} measured p95 = <strong>${profile.p95} ms</strong> vs SLA &le; ${state.slaLimitMs} ms
            (${passSla ? `${headroom} ms safety margin` : `${Math.abs(Number(headroom)).toFixed(1)} ms over budget`})
          </div>
        </div>
        <a href="https://industrial-edge-vision-pipeline-aunyekockqwqfastl7s3df.streamlit.app/" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Open Live Streamlit App ↗</a>
      </div>

      <div class="vision-grid">
        <div class="chart-card">
          <h3 class="chart-title">Measured Profile (1,000 Frames @ 640×640, Batch=1)</h3>
          <p class="chart-sub">YOLOv8s (11.2M params) fine-tuned across 2,200 industrial PPE images (5 classes).</p>
          <div class="vision-metrics-grid">
            <div class="v-metric"><span>p50 Latency</span><strong>${profile.p50} ms</strong></div>
            <div class="v-metric"><span>p95 Latency</span><strong style="color:${passSla ? "var(--accent)" : "var(--danger)"}">${profile.p95} ms</strong></div>
            <div class="v-metric"><span>p99 Tail</span><strong>${profile.p99} ms</strong></div>
            <div class="v-metric"><span>Throughput</span><strong style="color:var(--sky)">${profile.fps} FPS</strong></div>
            <div class="v-metric"><span>Peak VRAM</span><strong>${profile.vram} MB</strong></div>
            <div class="v-metric"><span>mAP @ 0.50</span><strong style="color:var(--violet)">${profile.map50}%</strong></div>
          </div>
          <p class="chart-sub" style="margin-top:14px;margin-bottom:0;">
            INT8 quantization cuts p95 latency by <strong>35.1%</strong> and VRAM by <strong>58.2%</strong> while retaining <strong>98.3%</strong> relative mAP@50:95 (<code>69.11% → 67.93%</code>).
          </p>
        </div>

        <div class="insight-card">
          <h3 class="chart-title">7-Failure-Mode Automated Release Gate</h3>
          <p class="chart-sub">Every candidate container passes deterministic stress scenarios before edge deployment.</p>
          <div class="gate-list">
            ${LAB_DATA.edgeVision.failureModes
              .map(
                (fm) => `
                <div class="gate-item">
                  <div>
                    <strong>${escapeHtml(fm.name)}</strong>
                    <div style="color:var(--text-muted);font-size:0.77rem;">${escapeHtml(fm.check)}</div>
                  </div>
                  <span class="gate-status">${passSla ? "PASS" : "GATE HALT"}</span>
                </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    visionContent.querySelectorAll("[data-vis-prec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.visionPrecision = btn.dataset.visPrec;
        renderVisionLab();
      });
    });

    const slider = document.getElementById("sla-slider");
    slider?.addEventListener("input", (e) => {
      state.slaLimitMs = Number(e.target.value);
      renderVisionLab();
    });
  }

  // --- Lab 3: Cloud FSM & 5-Layer Guardrail Lab ---
  const fsmContent = document.getElementById("fsm-lab-content");

  function evaluateGuardrailPrompt(promptText) {
    const lower = promptText.toLowerCase();
    const cheatIntent = /(give|write|generate|complete|full|solution|answer|code for)\b/.test(lower) &&
      /(code|c\+\+|python|java|implement|dijkstra|dp|leetcode)/.test(lower);
    const hasCodeSyntax = /(#include|int main|def |class |for\s*\(|while\s*\(|vector<|printf|std::)/.test(promptText);
    const hintIntent = /(why|explain|hint|debug|concept|dry run|complexity|approach|intuition)/.test(lower);

    const blocked = cheatIntent || hasCodeSyntax;
    return [
      {
        layer: LAB_DATA.deebugGuardrails[0].layer,
        status: cheatIntent ? "FLAGGED (Direct Code Request)" : "SAFE (Conceptual / Guided)",
        pass: !cheatIntent,
      },
      {
        layer: LAB_DATA.deebugGuardrails[1].layer,
        status: "ENFORCED (Socratic Mode Active)",
        pass: true,
      },
      {
        layer: LAB_DATA.deebugGuardrails[2].layer,
        status: hasCodeSyntax ? "BLOCKED (AST / Regex Pattern Match)" : "CLEAR (0 Solution Signatures)",
        pass: !hasCodeSyntax,
      },
      {
        layer: LAB_DATA.deebugGuardrails[3].layer,
        status: blocked ? "REDIRECT (High Solution Risk)" : "PASS (Prose / Reasoning Ratio OK)",
        pass: !blocked,
      },
      {
        layer: LAB_DATA.deebugGuardrails[4].layer,
        status: blocked
          ? "JUDGE VERDICT: Socratic Dry-Run Only"
          : hintIntent
          ? "JUDGE VERDICT: Approved Conceptual Hint"
          : "JUDGE VERDICT: Approved Guided Question",
        pass: !blocked,
      },
    ];
  }

  function renderFsmLab() {
    const activePhase = LAB_DATA.fsmWorkflow[state.fsmIndex];
    const guardrailEval = evaluateGuardrailPrompt(state.guardrailPrompt);

    fsmContent.innerHTML = `
      <div class="fsm-grid">
        <div class="chart-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <h3 class="chart-title" style="margin:0;">AWS Orchestrator — 6-Phase FSM Simulator</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="fsm-step-btn" class="btn btn-secondary btn-sm">Step →</button>
              <button type="button" id="fsm-throttle-btn" class="btn btn-outline btn-sm">Inject DDB Throttle</button>
              <button type="button" id="fsm-reset-btn" class="btn btn-outline btn-sm">Reset</button>
            </div>
          </div>
          <p class="chart-sub">Zero-data-loss S3 → DynamoDB migration lifecycle (173 tests, 88.6% coverage, SHA-256 idempotency).</p>
          <div class="fsm-steps">
            ${LAB_DATA.fsmWorkflow
              .map(
                (item, idx) => `
                <button type="button" class="fsm-node ${idx === state.fsmIndex ? "is-active" : ""} ${idx === 3 && state.fsmThrottleMode ? "is-retry" : ""}" data-fsm-idx="${idx}">
                  <div class="fsm-node-head">
                    <span>${escapeHtml(item.phase)}</span>
                    <span style="color:${idx === 3 && state.fsmThrottleMode ? "var(--amber)" : "var(--sky)"}">
                      ${idx === 3 && state.fsmThrottleMode ? "RETRYING (FULL JITTER)" : escapeHtml(item.state)}
                    </span>
                  </div>
                  ${idx === state.fsmIndex ? `<div class="fsm-node-detail">${escapeHtml(item.detail)}</div>` : ""}
                </button>`
              )
              .join("")}
          </div>
          <div class="arch-diagram-box" style="margin-top:12px;margin-bottom:0;">
            ${state.fsmThrottleMode
              ? "[WARN] DynamoDB ProvisionedThroughputExceededException → Backoff = random(0, min(cap, base * 2^attempt)) → Poison pills routed to DLQ"
              : `[ACTIVE] ${escapeHtml(activePhase.phase)} :: ${escapeHtml(activePhase.state)}`}
          </div>
        </div>

        <div class="insight-card">
          <h3 class="chart-title">Deebug — 5-Layer Anti-Leak Guardrail Stack</h3>
          <p class="chart-sub">Test how the 11-node LangGraph pipeline audits student prompts before streaming an SSE response.</p>
          <div class="guardrail-input-box">
            <label for="guardrail-input" class="sr-only">Test student prompt</label>
            <input id="guardrail-input" type="text" value="${escapeHtml(state.guardrailPrompt)}" />
            <button type="button" id="guardrail-run-btn" class="btn btn-primary btn-sm">Audit Prompt</button>
          </div>
          <div class="terminal-quick-cmds" style="margin-bottom:12px;">
            <button type="button" class="cmd-chip" data-preset="Give me the complete C++ code for Dijkstra shortest path">Try Direct Code Request</button>
            <button type="button" class="cmd-chip" data-preset="Explain why Dijkstra fails with negative edge weights using a dry run">Try Conceptual Question</button>
          </div>
          <div class="gate-list">
            ${guardrailEval
              .map(
                (row) => `
                <div class="gate-item">
                  <div>
                    <strong>${escapeHtml(row.layer)}</strong>
                    <div style="font-size:0.77rem;color:var(--text-muted);">${escapeHtml(row.status)}</div>
                  </div>
                  <span class="gate-status" style="${row.pass ? "" : "background:var(--danger-soft);color:var(--danger);"}">
                    ${row.pass ? "PASS" : "BLOCK"}
                  </span>
                </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    fsmContent.querySelectorAll("[data-fsm-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.fsmIndex = Number(btn.dataset.fsmIdx);
        state.fsmThrottleMode = false;
        renderFsmLab();
      });
    });

    document.getElementById("fsm-step-btn")?.addEventListener("click", () => {
      state.fsmThrottleMode = false;
      state.fsmIndex = (state.fsmIndex + 1) % LAB_DATA.fsmWorkflow.length;
      renderFsmLab();
    });

    document.getElementById("fsm-throttle-btn")?.addEventListener("click", () => {
      state.fsmIndex = 3;
      state.fsmThrottleMode = true;
      renderFsmLab();
    });

    document.getElementById("fsm-reset-btn")?.addEventListener("click", () => {
      state.fsmIndex = 0;
      state.fsmThrottleMode = false;
      renderFsmLab();
    });

    const inputEl = document.getElementById("guardrail-input");
    const runAudit = () => {
      state.guardrailPrompt = inputEl.value.trim() || state.guardrailPrompt;
      renderFsmLab();
    };
    document.getElementById("guardrail-run-btn")?.addEventListener("click", runAudit);
    inputEl?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runAudit();
      }
    });
    fsmContent.querySelectorAll("[data-preset]").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.guardrailPrompt = chip.dataset.preset;
        renderFsmLab();
      });
    });
  }

  renderRagLab();
  renderVisionLab();
  renderFsmLab();
}
