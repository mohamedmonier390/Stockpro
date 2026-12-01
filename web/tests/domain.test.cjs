const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildDailyMeal,
  dailyMealRevenue,
  normalizeDailyMeal,
  serializeDailyMeal,
} = require('../domain.js');

const site = (name, breakfast, lunch, dinner) => ({
  name,
  breakfast_price: breakfast,
  lunch_price: lunch,
  dinner_price: dinner,
});

const counts = {
  date: '2026-12-01',
  timestamp: '2026-12-01T10:00:00.000Z',
  breakfast: 2,
  lunch: 3,
  dinner: 4,
  extraMeals: 1,
  id: 'meal-1',
};

test('new meal records capture current contract prices and use them for revenue', () => {
  const record = buildDailyMeal({
    site: site('موقع ألف', 10, 20, 30),
    ...counts,
  });

  assert.deepEqual(
    [record.breakfast_price, record.lunch_price, record.dinner_price],
    [10, 20, 30],
  );
  assert.equal(dailyMealRevenue(record, site('موقع ألف', 99, 99, 99)), 200);
});

test('editing quantities at the same site preserves previously saved prices', () => {
  const original = buildDailyMeal({
    site: site('موقع ألف', 10, 20, 30),
    ...counts,
  });
  const edited = buildDailyMeal({
    existing: original,
    site: site('موقع ألف', 100, 200, 300),
    ...counts,
    breakfast: 5,
    id: 'ignored-new-id',
  });

  assert.equal(edited.id, 'meal-1');
  assert.deepEqual(
    [edited.breakfast_price, edited.lunch_price, edited.dinner_price],
    [10, 20, 30],
  );
  assert.equal(dailyMealRevenue(edited, site('موقع ألف', 100, 200, 300)), 230);
});

test('reassigning an existing meal to another site captures that site prices', () => {
  const original = buildDailyMeal({
    site: site('موقع ألف', 10, 20, 30),
    ...counts,
  });
  const reassigned = buildDailyMeal({
    existing: original,
    site: site('موقع باء', 7, 8, 9),
    ...counts,
  });

  assert.equal(reassigned.site_name, 'موقع باء');
  assert.deepEqual(
    [reassigned.breakfast_price, reassigned.lunch_price, reassigned.dinner_price],
    [7, 8, 9],
  );
});

test('legacy records without price snapshots remain readable and fall back to contract prices', () => {
  const legacy = normalizeDailyMeal({
    s: 'موقع قديم',
    t: '2026-11-15T10:00:00.000Z',
    b: 1,
    l: 2,
    d: 3,
    e: 0,
    id: 'legacy-1',
  });

  assert.equal(legacy.breakfast_price, null);
  assert.equal(legacy.lunch_price, null);
  assert.equal(legacy.dinner_price, null);
  assert.equal(dailyMealRevenue(legacy, site('موقع قديم', 11, 22, 33)), 154);
});

test('price snapshots survive the same JSON structure used by cloud sync', () => {
  const original = buildDailyMeal({
    site: site('موقع جيم', 12.5, 24, 36.5),
    ...counts,
  });
  const payload = JSON.parse(JSON.stringify(serializeDailyMeal(original)));
  const restored = normalizeDailyMeal(payload);

  assert.deepEqual(
    [restored.breakfast_price, restored.lunch_price, restored.dinner_price],
    [12.5, 24, 36.5],
  );
  assert.equal(dailyMealRevenue(restored, site('موقع جيم', 99, 99, 99)), 242.5);
});
