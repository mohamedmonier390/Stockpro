(function attachStockProDomain(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StockProDomain = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function createStockProDomain() {
  function number(value) {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function priceFromRecord(record, shortKey, longKey) {
    const value = record[shortKey] ?? record[longKey];
    return value == null ? null : number(value);
  }

  function normalizeDailyMeal(record) {
    const raw = record || {};
    const timestamp = String(raw.t ?? raw.timestamp ?? '');
    return {
      site_name: String(raw.s ?? raw.site_name ?? ''),
      timestamp,
      date: String(raw.date ?? timestamp.slice(0, 10)),
      breakfast: number(raw.b ?? raw.breakfast),
      lunch: number(raw.l ?? raw.lunch),
      dinner: number(raw.d ?? raw.dinner),
      extra_meals: number(raw.e ?? raw.extra_meals),
      id: raw.id ?? String(timestamp || Date.now()),
      breakfast_price: priceFromRecord(raw, 'bp', 'breakfast_price'),
      lunch_price: priceFromRecord(raw, 'lp', 'lunch_price'),
      dinner_price: priceFromRecord(raw, 'dp', 'dinner_price'),
    };
  }

  function serializeDailyMeal(meal) {
    return {
      s: meal.site_name || '',
      t: meal.timestamp || '',
      b: number(meal.breakfast),
      l: number(meal.lunch),
      d: number(meal.dinner),
      e: number(meal.extra_meals),
      id: meal.id ?? null,
      bp: meal.breakfast_price == null ? null : number(meal.breakfast_price),
      lp: meal.lunch_price == null ? null : number(meal.lunch_price),
      dp: meal.dinner_price == null ? null : number(meal.dinner_price),
    };
  }

  function buildDailyMeal({
    existing = null,
    site,
    date,
    timestamp,
    breakfast,
    lunch,
    dinner,
    extraMeals,
    id,
  }) {
    const sameSite = !!existing && existing.site_name === site.name;
    const capturePrice = (savedPrice, contractPrice) => {
      if (sameSite) {
        return savedPrice == null ? null : number(savedPrice);
      }
      return number(contractPrice);
    };

    return {
      site_name: site.name,
      date,
      timestamp,
      breakfast: number(breakfast),
      lunch: number(lunch),
      dinner: number(dinner),
      extra_meals: number(extraMeals),
      id: existing?.id ?? id,
      breakfast_price: capturePrice(existing?.breakfast_price, site.breakfast_price),
      lunch_price: capturePrice(existing?.lunch_price, site.lunch_price),
      dinner_price: capturePrice(existing?.dinner_price, site.dinner_price),
    };
  }

  function dailyMealRevenue(meal, site) {
    return number(meal.breakfast) * number(meal.breakfast_price ?? site.breakfast_price)
      + number(meal.lunch) * number(meal.lunch_price ?? site.lunch_price)
      + number(meal.dinner) * number(meal.dinner_price ?? site.dinner_price);
  }

  return {
    normalizeDailyMeal,
    serializeDailyMeal,
    buildDailyMeal,
    dailyMealRevenue,
  };
});
