// "Left" and "Left per day" (MP-13 C). Left is a typed amount minus the spending entries first added to the
// log after it, dated from its start day to its end date; a monthly entry counts by month. Position in the
// log decides what is "after", never the phone's clock, so an edit, Undo or restore does not make an old
// entry new. Without a typed amount, a monthly target gives both numbers. Pure; tested by scripts/test_money.js.
import * as money from "./money.js";
import * as bd from "./budget-data.js";
import { fold } from "./cal-log.js";

const dayNo = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
export const monthEnd = (ymd) => { const [y, m] = ymd.split("-").map(Number); return `${ymd.slice(0, 7)}-${new Date(y, m, 0).getDate()}`; };

function counted(raw, exps, safe) {
  const first = new Map();
  raw.ops.forEach((o, i) => { if (o && o.op === "add" && !first.has(o.id)) first.set(o.id, i); });
  const mark = first.get(bd.SAFE_ID);
  return exps.filter((e) => {
    if (!(first.get(e.id) > mark)) return false;
    const [v, a, b] = e.monthly ? [e.date, safe.from, safe.until].map(bd.monthOf) : [e.date, safe.from, safe.until];
    return v >= a && v <= b;
  });
}

// raw: the stored log; exps: its live expenses. target: the card's target, if any.
// kind "safe" (typed amount), "target", "passed" (the end date is over) or "none".
export function three(raw, exps, { today, home, rates, target }) {
  const upTo = exps.reduce((best, e) => (e.date <= today && e.date > best ? e.date : best), "");
  const safe = raw && fold(raw).find((i) => i.id === bd.SAFE_ID && i.kind === "safe");
  let from = "";
  let until = monthEnd(today);
  let list;
  let source;
  if (safe) {
    ({ from, until } = safe);
    if (until < today) return { kind: "passed", upTo, until };
    source = safe;
    list = counted(raw, exps, safe);
  } else if (target && target.per === "month" && target.minor > 0) {
    source = target;
    list = bd.inMonth(exps, bd.monthOf(today));
  } else return { kind: "none", upTo };
  // In the shown currency when there is a rate, else in the amount's own.
  const shown = money.convert(source.minor, source.cur, home, rates);
  const cur = shown === null ? source.cur : home;
  const amount = shown === null ? source.minor : shown;
  const spent = money.totals(list, cur, rates);
  const left = amount - spent.total;
  const days = dayNo(until) - dayNo(today) + 1;
  return {
    kind: safe ? "safe" : "target", cur, amount, spent: spent.total, left, days, from, until, upTo,
    perDay: left > 0 ? Math.floor(left / days) : 0, // rounded down: never more than there is
    monthly: safe ? money.totals(list.filter((e) => e.monthly), cur, rates).total : 0,
    missing: spent.missing,
  };
}
