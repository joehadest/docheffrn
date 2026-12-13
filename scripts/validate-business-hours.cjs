// node scripts/validate-business-hours.cjs — sem rede ou banco.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const filename = require('node:path').resolve(__dirname, '../src/utils/timeUtils.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const mod = new Module(filename, module);
mod._compile(compiled.outputText, filename);
const { isRestaurantOpen, getRestaurantStatus, validateBusinessHours, formatBusinessHours, toSlotSchedule } = mod.exports;

let checks = 0;
function check(actual, expected) { assert.deepEqual(actual, expected); checks++; }
const slot = (start, end) => ({ start, end });
const day = (...slots) => ({ open: true, slots });
const lunch = slot('11:00', '14:30');
const dinner = slot('18:00', '22:00');
const night = slot('22:00', '02:00');
const closed = { open: false, slots: [dinner] };
const week = { monday: day(lunch, dinner), tuesday: day(lunch), wednesday: closed };
const monday = time => new Date(`2026-12-14T${time}:00-03:00`);
const status = time => getRestaurantStatus(week, monday(time));
check(validateBusinessHours(week), null);
check(formatBusinessHours(week.monday), '11:00 – 14:30 · 18:00 – 22:00');
check(formatBusinessHours(closed), 'Fechado');
for (const time of ['11:00', '12:30', '14:29', '18:00', '21:59']) {
  check(isRestaurantOpen(week, monday(time)), true);
  check(status(time).nextOpening, null);
}
for (const time of ['00:00', '10:59', '14:30', '16:00', '22:00', '23:59']) {
  check(isRestaurantOpen(week, monday(time)), false);
}
check(status('09:00').nextOpening, 'hoje às 11:00');
check(status('09:00').openingLabel, 'Abre às 11:00');
check(status('15:00').nextOpening, 'hoje às 18:00');
check(status('15:00').openingLabel, 'Volta às 18:00');
check(status('22:10').nextOpening, 'amanhã às 11:00');
check(getRestaurantStatus({ monday: closed }, monday('19:00')).nextOpening, null);
check(getRestaurantStatus({ monday: closed, thursday: day(lunch) }, monday('19:00')).nextOpening, 'quinta-feira às 11:00');
check(getRestaurantStatus({ monday: day(lunch) }, monday('19:00')).nextOpening, 'segunda-feira às 11:00');
check(isRestaurantOpen(null, monday('12:30')), false);
const legacy = { monday: { open: true, ...lunch } };
check(toSlotSchedule(legacy), { monday: day(lunch) });
check(toSlotSchedule(toSlotSchedule(week)), week);
check(isRestaurantOpen(legacy, monday('12:00')), true);
check(formatBusinessHours({ open: true, start: '9:30', end: '12:00:00' }), '09:30 – 12:00');
check(isRestaurantOpen({ monday: { ...legacy.monday, slots: [dinner] } }, monday('12:00')), false);
const overnight = { sunday: day(lunch, night), monday: closed };
check(isRestaurantOpen(overnight, new Date('2026-12-14T02:59:00Z')), true);
check(isRestaurantOpen(overnight, monday('00:00')), true);
check(isRestaurantOpen(overnight, monday('01:59')), true);
check(isRestaurantOpen(overnight, monday('02:00')), false);
check(isRestaurantOpen({ monday: day(night) }, monday('01:00')), false);
check(isRestaurantOpen({ sunday: { open: true, ...night } }, monday('01:00')), true);
check(getRestaurantStatus(overnight, monday('01:30')).isOpen, true);
check(validateBusinessHours({ sunday: day(night), monday: day(slot('02:00', '06:00')) }), null);
check(validateBusinessHours({ monday: day(lunch, dinner, night) }), null);
for (const invalid of [
  day(), day(lunch, dinner, night, lunch), day(lunch, slot('14:00', '16:00')),
  day(night, lunch), day(dinner, lunch), day(slot('11:00', '11:00')),
  day(slot('24:00', '01:00')), day(slot('9:00', '15:00')), day(slot('08:60', '10:00')),
  day(slot('10:00', '')), day(null), { open: true, slots: '11:00' },
]) check(typeof validateBusinessHours({ monday: invalid }), 'string');
check(typeof validateBusinessHours({ saturday: day(night), sunday: day(slot('01:00', '03:00')) }), 'string');
console.log(`Horários de funcionamento: ${checks} verificações passaram.`);
