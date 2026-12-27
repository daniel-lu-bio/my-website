// The six checks from sourcing.py, rewritten in JavaScript so they run in the page.
// Keep the rules the same as sourcing.py: a blank is a question, never a guess.
const Engine = (() => {
  const DAY = 864e5;
  const COLUMNS = {
    quotes: "supplier,quote_date,drawing_rev,price,currency,price_per,min_qty,lead_time,tooling_usd,freight_each_usd,duty_pct",
    shortages: "part,supplier,on_hand,weekly_use,next_delivery,confirmed,approved_sources,weekly_revenue_at_risk",
    suppliers: "id,supplier,type,issue,raised_by,waiting_on,opened,due,last_update,level,stops_work,value_usd,status",
    forecast: "part,supplier,weekly_demand,weekly_used_last_year,on_hand,on_order,lead_weeks,min_qty",
    variance: "part,supplier,qty,standard,paid,last_paid,usual_qty",
    savings: "id,project,type,old_price,new_price,yearly_qty,received_qty",
  };

  function parse(text) {
    const rows = [[""]];
    let quoted = false;
    text = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
    for (let i = 0; i < text.length; i++) {
      const c = text[i], row = rows[rows.length - 1];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
        else if (c === '"') quoted = false;
        else row[row.length - 1] += c;
      } else if (c === '"') quoted = true;
      else if (c === ",") row.push("");
      else if (c === "\n") rows.push([""]);
      else row[row.length - 1] += c;
    }
    const [head, ...body] = rows.filter(r => r.some(c => c.trim()));
    if (!head) return [];
    return body.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || "").trim()])));
  }

  function load(job, text) {
    const rows = parse(text);
    if (!rows.length) throw new Error("There are no rows under the column names.");
    const missing = COLUMNS[job].split(",").filter(c => !(c in rows[0]));
    if (missing.length) throw new Error("Missing columns: " + missing.join(", "));
    return rows;
  }

  function num(text) {
    text = (text || "").replace(/[$,]/g, "").trim();
    if (!text) return null;
    const n = Number(text);
    if (!Number.isFinite(n)) throw new Error(`"${text}" is not a number.`);
    return n;
  }
  function day(text) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text), t = m && Date.UTC(m[1], m[2] - 1, m[3]);
    if (!m || new Date(t).toISOString().slice(0, 10) !== text) throw new Error(`"${text}" is not a date like 2027-01-18.`);
    return t / DAY;
  }
  // Python rounds an exact half to the even digit; do the same so the two versions agree.
  function round(x, places) {
    const scaled = x * 10 ** places, low = Math.floor(scaled);
    const tie = Math.abs(x * 2 ** (places + 1)) % 2 === 1; // only these fractions are exact halves in binary
    return tie ? (low + low % 2) / 10 ** places : +x.toFixed(places);
  }
  const iso = d => new Date(d * DAY).toISOString().slice(0, 10);

  const supplierKey = name => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9 ]/g, " ").split(/\s+/)
    .filter(w => w && !["inc", "llc", "ltd", "co", "corp", "company"].includes(w)).join(" ");

  function weeks(text) {
    const m = /^([\d.]+)\s*(business days?|days?|weeks?)$/.exec(text.toLowerCase());
    if (!m) return null;
    return m[2].startsWith("business") ? m[1] / 5 : m[2].startsWith("day") ? m[1] / 7 : +m[1];
  }

  function quotes(rows, qty, rev, fx) {
    const notes = [], groups = new Map(), out = [], left = [];
    for (const r of rows) {
      const k = supplierKey(r.supplier);
      groups.set(k, [...(groups.get(k) || []), r]);
    }
    const drop = (name, why) => { notes.push(`${name}: ${why}`); left.push({ supplier: name, why }); };
    for (let qs of groups.values()) {
      const name = qs[0].supplier, mine = [];
      const note = text => { notes.push(text); mine.push(text); };
      const spellings = [...new Set(qs.map(q => q.supplier))].sort();
      if (spellings.length > 1) note(`Counted as one supplier: ${spellings.join(" / ")} (confirm they are the same company).`);
      if (rev) {
        const old = qs.filter(q => q.drawing_rev !== rev);
        qs = qs.filter(q => q.drawing_rev === rev);
        if (!qs.length) { drop(name, `quoted drawing revision ${old[0].drawing_rev || "(not given)"}, not ${rev}. Left out; ask for a new quote.`); continue; }
      }
      const newest = qs.map(q => q.quote_date).sort().pop();
      if (qs.some(q => q.quote_date < newest)) note(`${name}: used the ${newest} quote, not the older one.`);
      qs = qs.filter(q => q.quote_date === newest);
      const min = q => num(q.min_qty) || 0;
      const fits = qs.filter(q => min(q) <= qty);
      if (!fits.length) {
        const low = Math.min(...qs.map(min));
        drop(name, `smallest order is ${low.toLocaleString("en-US")}, above the ${qty.toLocaleString("en-US")} needed. Left out; ask for a price at ${qty.toLocaleString("en-US")}.`);
        continue;
      }
      const q = fits.reduce((a, b) => min(b) > min(a) ? b : a);
      const cur = q.currency || "USD";
      if (cur !== "USD" && !(fx[cur] > 0)) { drop(name, `quoted in ${cur}. Enter the exchange rate to include it.`); continue; }
      const price = num(q.price);
      if (price === null) { drop(name, "no price given. Left out."); continue; }
      const piece = price / (cur === "USD" ? 1 : fx[cur]) / (num(q.price_per) || 1);
      const freight = num(q.freight_each_usd), duty = num(q.duty_pct), tooling = num(q.tooling_usd), lead = weeks(q.lead_time);
      const missing = [["freight", freight], ["duty", duty], ["tooling", tooling], ["lead time", lead]].filter(x => x[1] === null).map(x => x[0]);
      if (missing.length) note(`${name}: did not give ${missing.join(", ")}. Ask before choosing.`);
      const landed = piece * (1 + (duty || 0) / 100) + (freight || 0);
      out.push({ supplier: name, piece, landed, tooling: tooling || 0, year1: landed * qty + (tooling || 0), weeks: lead,
        complete: !["freight", "duty", "tooling"].some(m => missing.includes(m)), missing, notes: mine, row: q });
    }
    out.sort((a, b) => a.year1 - b.year1);
    if (out.length && !out[0].complete) notes.unshift(`${out[0].supplier} looks cheapest, but its cost is not complete. Do not award yet.`);
    return { out, notes, left };
  }

  function variance(rows) {
    return rows.map(r => {
      const [qty, std, paid, last, usual] = ["qty", "standard", "paid", "last_paid", "usual_qty"].map(k => num(r[k]));
      if (!std) return { ...r, variance: null, cause: "No standard cost", next: "Set the standard with Finance, then measure" };
      const v = round((paid - std) * qty, 2) || 0;
      const [cause, next] = v === 0 ? ["On plan", ""]
        : last === null ? ["First purchase", "Check the quote behind the standard"]
        : paid === last ? ["Standard is out of date", "Update it at the next cost reset"]
        : paid > last && usual && qty < usual / 2 ? ["Small order", "Combine orders or ask for a price by volume"]
        : paid > last ? ["Supplier raised the price", "Ask what changed: material, processing, or labor"]
        : ["Price came down", "Confirm it will last, then update the standard"];
      return { ...r, variance: v, cause, next };
    }).sort((a, b) => key(a) - key(b));
    function key(o) { return o.variance === null ? -1e18 : -Math.abs(o.variance); }
  }

  function shortages(rows, today) {
    return rows.map(r => {
      const use = num(r.weekly_use), stock = num(r.on_hand), value = num(r.weekly_revenue_at_risk) || 0;
      if (!use || stock === null) return { ...r, runsOut: null, due: r.next_delivery ? day(r.next_delivery) : null, gap: null, value, rank: 1, status: "Data missing", next: "Get stock on hand and weekly use" };
      const runsOut = today + Math.trunc(stock / use * 7), due = r.next_delivery ? day(r.next_delivery) : null;
      const gap = due === null ? null : due - runsOut;
      let rank, status, next;
      if (due === null || gap > 0) {
        rank = 0; status = "Will run out";
        next = (num(r.approved_sources) || 0) > 1 ? "Ask for a partial shipment now; check the other approved source" : "Ask for a partial shipment now; start an alternate with Engineering";
      } else if (r.confirmed.toLowerCase() !== "yes") { rank = 2; status = "Date not confirmed"; next = "Get the ship date in writing"; }
      else { rank = 3; status = "Covered"; next = ""; }
      return { ...r, runsOut, due, gap, value, rank, status, next };
    }).sort((a, b) => a.rank - b.rank || b.value - a.value || (a.runsOut ?? -1e9) - (b.runsOut ?? -1e9));
  }

  function savings(rows) {
    const seen = new Set(), notes = [], out = [], totals = { cut: { planned: 0, realized: 0 }, avoided: { planned: 0, realized: 0 } };
    for (const r of rows) {
      if (seen.has(r.id)) { notes.push(`${r.id} is listed more than once. Counted once; check that the lines are the same project.`); continue; }
      seen.add(r.id);
      if (!Object.hasOwn(totals, r.type)) throw new Error(`${r.id}: type must be "cut" or "avoided", not "${r.type}".`);
      const each = num(r.old_price) - num(r.new_price);
      const planned = each * num(r.yearly_qty), realized = each * (num(r.received_qty) || 0);
      if (each < 0) notes.push(`${r.id} is a price increase. It lowers the total.`);
      totals[r.type].planned += planned; totals[r.type].realized += realized;
      out.push({ ...r, planned, realized });
    }
    return { out, totals, notes };
  }

  const COVER_ORDER = ["Short before the next lot can arrive", "Lead time not known", "No demand given", "More than needed", "Covered"];
  function forecast(rows, horizon) {
    return rows.map(r => {
      const [demand, stock, dueQty, lead, moq, used] = ["weekly_demand", "on_hand", "on_order", "lead_weeks", "min_qty", "weekly_used_last_year"].map(k => num(r[k]));
      if (!demand) return { ...r, cover: null, need: null, lead, status: "No demand given", next: "Confirm the build plan for this part" };
      const cover = ((stock || 0) + (dueQty || 0)) / demand;
      let need = Math.max(0, demand * horizon - (stock || 0) - (dueQty || 0));
      if (moq && need) need = Math.max(need, moq);
      let [status, next] = lead === null ? ["Lead time not known", "Ask the supplier for the lead time"]
        : cover < lead ? ["Short before the next lot can arrive", "Order now and ask the supplier to pull the date in"]
        : cover > horizon * 1.5 ? ["More than needed", "Hold the next order and use up stock first"] : ["Covered", ""];
      if (used && demand > used * 1.5) next = (next + ` Demand is ${round(demand / used, 1).toFixed(1)}x last year's use: confirm before sending it.`).trim();
      return { ...r, cover, need, lead, status, next };
    }).sort((a, b) => COVER_ORDER.indexOf(a.status) - COVER_ORDER.indexOf(b.status) || (a.cover ?? 0) - (b.cover ?? 0));
  }

  const SUPPLIER_PATH = ["Supplier's daily contact", "Supplier's account manager", "Supplier's operations manager", "Supplier's executive, with one of yours"];
  const TEAM_PATH = ["{}", "{} manager", "{} director", "Your executive"];
  const NORMAL = [1, 7, 14], URGENT = [0, 2, 5], QUIET_DAYS = 7;
  const isSupplier = side => side.toLowerCase() === "supplier";
  const contact = (o, level) => !o.waiting_on ? "nobody named" : isSupplier(o.waiting_on) ? SUPPLIER_PATH[level - 1] : TEAM_PATH[level - 1].replace("{}", o.waiting_on);
  const alsoTell = o => isSupplier(o.waiting_on) ? (isSupplier(o.raised_by) ? "" : o.raised_by)
    : isSupplier(o.raised_by) || !o.raised_by ? "Supplier" : `Supplier, ${o.raised_by}`;

  function suppliers(rows, today) {
    const issues = [], notes = [], sum = new Map(), history = new Map();
    for (const r of rows) {
      const key = supplierKey(r.supplier), hk = key + "|" + r.type;
      history.set(hk, { key, type: r.type, ids: [...(history.get(hk)?.ids || []), r.id] });
      if (r.status.toLowerCase() === "closed") continue;
      const urgent = r.stops_work.toLowerCase() === "yes";
      const late = r.due ? today - day(r.due) : null, quiet = today - day(r.last_update || r.opened), now = Math.trunc(num(r.level) || 1);
      if (now < 1 || now > 4) throw new Error(`${r.id}: level must be 1 to 4.`);
      let should = urgent ? 2 : 1;
      if (late > 0) should = Math.max(should, 1 + (urgent ? URGENT : NORMAL).filter(d => late >= d).length);
      const [rank, next] = !r.waiting_on ? [1, "Decide who has to act next"]
        : should > now ? [0, `Escalate to level ${should}: ${contact(r, should)}`]
        : late === null ? [1, `Get a date in writing from: ${contact(r, now)}`]
        : late > 0 ? [1, `Overdue: get a new date from: ${contact(r, now)}`]
        : quiet >= QUIET_DAYS ? [2, `No update for ${quiet} days: ask ${contact(r, now)}`] : [3, "On track"];
      const o = { ...r, key, age: today - day(r.opened), late, now, should: Math.max(should, now), value: num(r.value_usd) || 0, rank, urgent, next, tell: alsoTell(r) };
      o.who = contact(r, o.should);
      issues.push(o);
      if (!sum.has(key)) sum.set(key, { supplier: r.supplier, open: 0, on_them: 0, on_us: 0, shortages: 0, invoices: 0, unpaid: 0, oldest: 0, level: 1, act: 0 });
      const s = sum.get(key);
      s.open++;
      if (r.waiting_on) s[isSupplier(r.waiting_on) ? "on_them" : "on_us"]++;
      if (r.type === "shortage") s.shortages++;
      if (r.type === "invoice") { s.invoices++; s.unpaid += o.value; }
      s.oldest = Math.max(s.oldest, o.age); s.level = Math.max(s.level, o.should); s.act += rank < 3;
    }
    for (const h of history.values()) if (h.ids.length > 1 && sum.has(h.key))
      notes.push(`${sum.get(h.key).supplier}: ${h.ids.length} ${h.type} issues on record (${h.ids.join(", ")}). Fix the cause, not only the latest one.`);
    for (const s of sum.values()) if (s.shortages && s.invoices)
      notes.unshift(`${s.supplier}: $${Math.round(s.unpaid).toLocaleString("en-US")} is unpaid while you need parts from them. Clear the invoice first, or they may hold the shipment.`);
    issues.sort((a, b) => a.rank - b.rank || b.urgent - a.urgent || b.should - a.should || b.value - a.value);
    return { issues, suppliers: [...sum.values()].sort((a, b) => b.level - a.level || b.act - a.act || b.open - a.open), notes };
  }

  return { COLUMNS, load, parse, num, day, iso, supplierKey, isSupplier, contact, quotes, variance, shortages, savings, forecast, suppliers };
})();
if (typeof module !== "undefined") module.exports = Engine;
