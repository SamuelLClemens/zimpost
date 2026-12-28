"""Sample data for the Today tests (ZP-TODAY-B): to-dos and own events through the real piece handles, no network.
Made-up words only. `cards12` swaps the fixture layout for 12 cards, the number mock-up B was measured with."""

# Tasks: one due today (Now), one tomorrow, nine more over the week and a few undated (Later). Events: one tomorrow 17:00.
SEED = """(async () => {
  (await import('/js/lib/store.js')).set('lastExport', (await import('/js/lib/download.js')).stamp());   // no backup reminder here (test_safety.py covers it)
  const log = await import('/js/lib/cal-log.js'), pieces = await import('/js/lib/pieces.js');
  const add = (lg, item) => log.append(lg, {op: 'add', id: log.newId(), item});
  let todo = log.emptyLog();
  const today = log.todayYmd();
  todo = add(todo, {text: 'Call the dentist', due: today, done: false});
  todo = add(todo, {text: 'Pay water bill', due: log.addDays(today, 1), done: false});
  ['Buy stamps', 'Book train tickets', 'Return library books', 'Plan the week', 'Renew form', 'Call Dana', 'Trip ideas note', 'Water the plants', 'Sort the drawer'].forEach((text, i) => {
    todo = add(todo, {text, due: i < 7 ? log.addDays(today, 2 + (i % 5)) : '', done: false});
  });
  await pieces.handle('p-c-todo', 'todo', 'log').write(todo);
  let cal = log.emptyLog();
  cal = add(cal, {date: log.addDays(today, 1), allDay: false, time: '17:00', end: '18:00', type: 'event', title: 'Piano lesson', place: '', note: '', remind: -1});
  await pieces.handle('p-c-calendar', 'calendar', 'log').write(cal);
  return true;
})()"""

CARDS12 = """(async () => {
  const st = await import('/js/lib/store.js');
  const mk = (type, extra = {}) => ({cid: 'c-' + type, pieceId: null, type, collapsed: false, size: 'compact', span: 1, config: {}, ...extra});
  st.set('layout', {schema: 1, mode: 'stack', cards: [mk('calendar'), mk('todo'), mk('weather', {config: {placeId: 'pl-1'}}), mk('habits'), mk('people'), mk('budget'),
    mk('stocks'), mk('news', {size: 'full'}), mk('sports'), mk('notes'), mk('tools'), mk('calm')]});
  return true;
})()"""
