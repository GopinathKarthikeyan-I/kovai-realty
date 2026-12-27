/* =========================================================
   WHATSAPP POSTER GENERATOR — 4 templates, 1080 x 1350 PNG
   classic & modern are free; commercial & luxury are Premium
   ========================================================= */
(function () {
  const W = 1080, H = 1350;
  const TEMPLATES = [
    { id: "classic",    key: "tpl_classic",    premium: false, pal: { bg: "#ffffff", ink: "#0f172a", main: "#0B3C8C", main2: "#1E5BC6", acc: "#F59E0B", accInk: "#1a1200", muted: "#5b6b82" } },
    { id: "modern",     key: "tpl_modern",     premium: false, pal: { bg: "#f6f5f2", ink: "#111111", main: "#111111", main2: "#444444", acc: "#e4572e", accInk: "#ffffff", muted: "#6b6b6b" } },
    { id: "commercial", key: "tpl_commercial", premium: true,  pal: { bg: "#0f1b2d", ink: "#ffffff", main: "#14253f", main2: "#22406b", acc: "#FFC233", accInk: "#14110a", muted: "#a9b7cc" } },
    { id: "luxury",     key: "tpl_luxury",     premium: true,  pal: { bg: "#0b0b0b", ink: "#f3e7c9", main: "#1a1a1a", main2: "#2a2a2a", acc: "#C9A227", accInk: "#0b0b0b", muted: "#bfae86" } }
  ];
  const SANS = '"Inter", "Noto Sans Tamil", system-ui, sans-serif';
  const SERIF = '"Noto Serif", "Noto Serif Tamil", Georgia, serif';

  function loadImg(src) {
    return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  }
  function photoFor(l, pal) {
    if (l.photos && l.photos[0]) return loadImg(l.photos[0]);
    let svg = KR.art(l.type, l.id)
      .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" ')
      .split("var(--primary-2)").join(pal.main2).split("var(--primary)").join(pal.main).split("var(--accent)").join(pal.acc);
    return loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  }
  function cover(ctx, img, x, y, w, h) {
    if (!img) { ctx.fillStyle = "#cbd5e1"; ctx.fillRect(x, y, w, h); return; }
    const s = Math.max(w / img.width, h / img.height), iw = img.width * s, ih = img.height * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); ctx.restore();
  }
  function wrap(ctx, text, x, y, maxW, lineH, maxLines) {
    const words = String(text).split(/\s+/); let line = "", n = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        n++; if (n === maxLines) { ctx.fillText(line + "…", x, y); return y + lineH; }
        ctx.fillText(line, x, y); y += lineH; line = words[i];
      } else line = test;
    }
    if (line) { ctx.fillText(line, x, y); y += lineH; }
    return y;
  }
  function round(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function pill(ctx, text, x, y, bg, fg, font) {
    ctx.font = font; const w = ctx.measureText(text).width + 40;
    ctx.fillStyle = bg; round(ctx, x, y, w, 56, 28); ctx.fill();
    ctx.fillStyle = fg; ctx.textBaseline = "middle"; ctx.fillText(text, x + 20, y + 29); ctx.textBaseline = "alphabetic";
    return x + w + 14;
  }

  function info(l) {
    const t = KR.t;
    const facts = [
      l.bhk ? l.bhk + " " + t("bhk") : "",
      KR.sizeLine(l),
      l.facing ? l.facing + (KR.lang === "ta" ? " திசை" : " facing") : "",
      (l.approval || []).length ? l.approval.join(" · ") : "",
      (l.water || [])[0] ? t("w_" + l.water[0]) : "",
      l.roadFt ? l.roadFt + " ft road" : ""
    ].filter(Boolean);
    const tag = l.purpose === "rent" ? (KR.lang === "ta" ? "வாடகைக்கு" : "FOR RENT") : (l.type === "commercial" ? (KR.lang === "ta" ? "விற்பனைக்கு" : "FOR SALE / LEASE") : (KR.lang === "ta" ? "விற்பனைக்கு" : "FOR SALE"));
    const price = KR.money(l.price, l.purpose) + (l.purpose === "rent" ? t("per_month") : "");
    const contact = l.mine && l.ownerWa ? "WhatsApp: +91 " + l.ownerWa.replace(/(\d{5})(\d{5})/, "$1 $2") : (KR.lang === "ta" ? "தொடர்புக்கு: " : "Enquire: ") + KR.L(SITE.brand) + " · " + l.id;
    return { title: KR.title(l), loc: KR.locName(l.locality) + (KR.lang === "ta" ? ", கோயம்புத்தூர்" : ", Coimbatore"), facts, tag, price, rate: KR.rate(l), contact, brand: KR.L(SITE.brand), tagline: KR.t("tagline_short"), project: l.project || "" };
  }

  async function draw(canvas, l, tplId) {
    const tpl = TEMPLATES.find(x => x.id === tplId) || TEMPLATES[0], p = tpl.pal;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d"), d = info(l), img = await photoFor(l, p);
    ctx.fillStyle = p.bg; ctx.fillRect(0, 0, W, H);

    if (tpl.id === "classic") {
      ctx.fillStyle = p.main; ctx.fillRect(0, 0, W, 130);
      ctx.fillStyle = p.acc; round(ctx, 50, 33, 64, 64, 14); ctx.fill();
      ctx.fillStyle = p.accInk; ctx.font = `800 30px ${SANS}`; ctx.textAlign = "center"; ctx.fillText(SITE.shortLogo, 82, 76); ctx.textAlign = "left";
      ctx.fillStyle = "#fff"; ctx.font = `800 40px ${SANS}`; ctx.fillText(d.brand, 134, 72);
      ctx.font = `500 22px ${SANS}`; ctx.globalAlpha = .85; ctx.fillText(d.tagline + " · kovai.app", 134, 104); ctx.globalAlpha = 1;
      cover(ctx, img, 0, 130, W, 620);
      pill(ctx, d.tag, 50, 160, p.acc, p.accInk, `800 28px ${SANS}`);
      ctx.fillStyle = p.acc; ctx.fillRect(0, 750, W, 120);
      ctx.fillStyle = p.accInk; ctx.font = `800 64px ${SANS}`; ctx.fillText(d.price, 50, 832);
      ctx.font = `600 30px ${SANS}`; ctx.textAlign = "right"; ctx.fillText(d.rate, W - 50, 828); ctx.textAlign = "left";
      ctx.fillStyle = p.ink; ctx.font = `800 48px ${SANS}`; let y = wrap(ctx, d.title, 50, 940, W - 100, 58, 2);
      ctx.fillStyle = p.muted; ctx.font = `500 32px ${SANS}`; ctx.fillText("📍 " + d.loc + (d.project ? " · " + d.project : ""), 50, y + 6);
      let x = 50; y += 40;
      d.facts.slice(0, 4).forEach(f => { x = pill(ctx, f, x, y, "#EAF0FB", p.main, `600 26px ${SANS}`); });
      ctx.fillStyle = p.main; ctx.fillRect(0, H - 110, W, 110);
      ctx.fillStyle = "#fff"; ctx.font = `700 34px ${SANS}`; ctx.fillText("📞 " + d.contact, 50, H - 45);
    }

    if (tpl.id === "modern") {
      cover(ctx, img, 60, 60, W - 120, 760);
      ctx.fillStyle = p.acc; ctx.fillRect(60, 840, 120, 10);
      ctx.fillStyle = p.muted; ctx.font = `600 28px ${SANS}`; ctx.fillText(d.tag.toUpperCase() + "  ·  " + d.loc.toUpperCase(), 60, 910);
      ctx.fillStyle = p.ink; ctx.font = `800 54px ${SANS}`; let y = wrap(ctx, d.title, 60, 985, W - 120, 64, 2);
      ctx.font = `300 84px ${SANS}`; ctx.fillText(d.price, 60, y + 70);
      ctx.fillStyle = p.muted; ctx.font = `500 30px ${SANS}`; ctx.fillText(d.facts.slice(0, 4).join("   |   "), 60, y + 130);
      ctx.strokeStyle = "#d4d2cc"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(60, H - 120); ctx.lineTo(W - 60, H - 120); ctx.stroke();
      ctx.fillStyle = p.ink; ctx.font = `700 30px ${SANS}`; ctx.fillText(d.contact, 60, H - 65);
      ctx.textAlign = "right"; ctx.fillStyle = p.muted; ctx.font = `600 26px ${SANS}`; ctx.fillText(d.brand, W - 60, H - 75); ctx.font = `500 20px ${SANS}`; ctx.fillText("kovai.app", W - 60, H - 48); ctx.textAlign = "left";
    }

    if (tpl.id === "commercial") {
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 640); ctx.lineTo(0, 780); ctx.closePath(); ctx.clip();
      cover(ctx, img, 0, 0, W, 780); ctx.restore();
      ctx.fillStyle = p.acc; ctx.beginPath(); ctx.moveTo(0, 780); ctx.lineTo(W, 640); ctx.lineTo(W, 660); ctx.lineTo(0, 800); ctx.closePath(); ctx.fill();
      pill(ctx, d.tag, 50, 50, p.acc, p.accInk, `900 32px ${SANS}`);
      ctx.fillStyle = p.acc; ctx.font = `800 30px ${SANS}`; ctx.fillText(d.brand.toUpperCase() + "  ·  KOVAI.APP", 50, 870);
      ctx.fillStyle = p.ink; ctx.font = `800 52px ${SANS}`; let y = wrap(ctx, d.title, 50, 945, 600, 60, 3);
      ctx.fillStyle = p.muted; ctx.font = `500 30px ${SANS}`; ctx.fillText(d.loc, 50, y);
      ctx.fillStyle = p.acc; ctx.font = `900 76px ${SANS}`; ctx.fillText(d.price, 50, y + 100);
      ctx.fillStyle = p.muted; ctx.font = `600 30px ${SANS}`; ctx.fillText(d.rate, 50, y + 145);
      let fy = 900; ctx.font = `600 28px ${SANS}`;
      d.facts.slice(0, 5).forEach(f => { ctx.fillStyle = p.acc; ctx.fillRect(700, fy - 20, 12, 12); ctx.fillStyle = p.ink; ctx.fillText(f, 726, fy - 6); fy += 52; });
      ctx.fillStyle = p.acc; ctx.fillRect(0, H - 100, W, 100);
      ctx.fillStyle = p.accInk; ctx.font = `800 34px ${SANS}`; ctx.fillText("📞 " + d.contact, 50, H - 38);
    }

    if (tpl.id === "luxury") {
      ctx.strokeStyle = p.acc; ctx.lineWidth = 3; ctx.strokeRect(30, 30, W - 60, H - 60);
      ctx.lineWidth = 1; ctx.strokeRect(44, 44, W - 88, H - 88);
      ctx.fillStyle = p.acc; ctx.textAlign = "center"; ctx.font = `600 26px ${SERIF}`;
      ctx.fillText((KR.lang === "ta" ? "பிரீமியம் சொத்து" : "P R E M I U M   P R O P E R T Y"), W / 2, 120);
      cover(ctx, img, 110, 160, W - 220, 640);
      ctx.strokeStyle = p.acc; ctx.lineWidth = 4; ctx.strokeRect(110, 160, W - 220, 640);
      ctx.fillStyle = p.ink; ctx.font = `700 54px ${SERIF}`;
      const y = (function () { const words = d.title.split(" "); let line = "", yy = 890, n = 0;
        for (const w of words) { const tt = line ? line + " " + w : w; if (ctx.measureText(tt).width > W - 220 && line) { ctx.fillText(line, W / 2, yy); yy += 64; line = w; if (++n === 2) break; } else line = tt; }
        if (line && n < 2) { ctx.fillText(line, W / 2, yy); yy += 64; } return yy; })();
      ctx.fillStyle = p.muted; ctx.font = `italic 500 30px ${SERIF}`; ctx.fillText(d.loc + (d.project ? " · " + d.project : ""), W / 2, y);
      ctx.fillStyle = p.acc; ctx.fillRect(W / 2 - 60, y + 30, 120, 3);
      ctx.font = `700 78px ${SERIF}`; ctx.fillText(d.price, W / 2, y + 125);
      ctx.fillStyle = p.muted; ctx.font = `500 28px ${SANS}`; ctx.fillText(d.facts.slice(0, 4).join("  ◆  "), W / 2, y + 180);
      ctx.fillStyle = p.acc; ctx.font = `600 30px ${SERIF}`; ctx.fillText(d.contact, W / 2, H - 80);
      ctx.textAlign = "left";
    }
    return canvas;
  }

  // Template picker used on the post page
  const SAMPLE = { id: "KH-SAMPLE", purpose: "buy", type: "villa", locality: "vadavalli", price: 12500000, bhk: 3, areaSqft: 1850, plotCents: 4.2, facing: "E", approval: ["DTCP"], water: ["siruvani"] };
  function picker(el, selected) {
    el.innerHTML = TEMPLATES.map(tp => `<label class="tpl-opt ${tp.id === selected ? "on" : ""}">
        <input type="radio" name="${el.dataset.name}" value="${tp.id}" hidden ${tp.id === selected ? "checked" : ""}>
        <canvas></canvas>${tp.premium ? `<span class="crown">👑 ${KR.t("premium_badge")}</span>` : ""}${KR.t(tp.key)}</label>`).join("");
    el.querySelectorAll(".tpl-opt").forEach((o, i) => {
      draw(o.querySelector("canvas"), SAMPLE, TEMPLATES[i].id);
      o.querySelector("input").addEventListener("change", () => el.querySelectorAll(".tpl-opt").forEach(x => x.classList.toggle("on", x.querySelector("input").checked)));
    });
  }

  async function download(l, tplId) {
    const c = document.createElement("canvas"); await draw(c, l, tplId);
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    const name = "KovaiHomeConnect-" + l.id + "-" + tplId + ".png";
    if (navigator.canShare && navigator.share) {
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: KR.title(l) }); return; } catch (e) { /* fall back to download */ } }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  window.POSTER = { TEMPLATES, draw, picker, download };
})();
