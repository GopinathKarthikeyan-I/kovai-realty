/* Tools: EMI, area converter, TN registration cost estimate */
(function () {
  const { t, num } = KR;
  const $ = (id) => document.getElementById(id);
  const rs = (x) => "₹" + num(Math.round(x));

  function emi() {
    const P = Number($("P").value) || 0, R = Number($("R").value), N = Number($("N").value);
    const r = R / 12 / 100, n = N * 12;
    const m = r ? P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P / n;
    $("Rv").textContent = R + "%"; $("Nv").textContent = N;
    $("emiOut").textContent = rs(m) + t("per_month");
    $("intOut").textContent = rs(m * n - P); $("totOut").textContent = rs(m * n);
  }
  ["P", "R", "N"].forEach(i => $(i).addEventListener("input", emi));

  // all units expressed in sq.ft
  const UNITS = [["cents", 435.6], ["sqft", 1], ["sqm", 10.7639], ["acre", 43560], ["ground", 2400], ["hectare", 107639.1]];
  let base = 435.6 * 3; // 3 cents
  function conv(skip) {
    $("conv").querySelectorAll("input").forEach(inp => {
      if (inp.dataset.u === skip) return;
      const f = UNITS.find(u => u[0] === inp.dataset.u)[1];
      inp.value = +(base / f).toFixed(4);
    });
  }
  function buildConv() {
    $("conv").innerHTML = UNITS.map(([u]) => `<div class="form-row"><label>${t(u)}</label><input type="number" min="0" step="any" data-u="${u}"></div>`).join("");
    $("conv").querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => {
      const f = UNITS.find(u => u[0] === inp.dataset.u)[1];
      base = (Number(inp.value) || 0) * f; conv(inp.dataset.u);
    }));
    conv();
  }

  function reg() {
    const V = Number($("V").value) || 0, sd = Number($("SD").value) || 0, rf = Number($("RF").value) || 0;
    $("sdOut").textContent = rs(V * sd / 100); $("rfOut").textContent = rs(V * rf / 100);
    $("regOut").textContent = rs(V * (sd + rf) / 100);
  }
  $("SD").value = SITE.stampDutyPct; $("RF").value = SITE.registrationPct;
  ["V", "SD", "RF"].forEach(i => $(i).addEventListener("input", reg));

  function render() { emi(); buildConv(); reg(); }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", render);
})();
