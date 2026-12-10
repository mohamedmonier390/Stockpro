import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:stockpro/main.dart';

void main() {
  group('daily meal revenue price snapshots', () {
    final date = DateTime.utc(2026, 11, 29);

    test('uses prices captured when the meal record was created', () {
      final day = Day(
        'موقع ألف',
        date,
        2,
        3,
        4,
        1,
        breakfastPrice: 10,
        lunchPrice: 20,
        dinnerPrice: 30,
      );
      final contractAfterPriceChange = Site('موقع ألف', 'عميل', 15, 25, 35);

      expect(dayRevenue(day, contractAfterPriceChange), 2 * 10 + 3 * 20 + 4 * 30);
    });

    test('keeps legacy records readable when no historical prices exist', () {
      final legacyDay = Day.fromMap({'s': 'موقع باء', 't': date.toIso8601String(), 'b': 1, 'l': 2, 'd': 3, 'e': 0});
      final currentContract = Site('موقع باء', 'عميل', 11, 22, 33);

      expect(dayRevenue(legacyDay, currentContract), 11 + 2 * 22 + 3 * 33);
      expect(legacyDay.breakfastPrice, isNull);
      expect(legacyDay.lunchPrice, isNull);
      expect(legacyDay.dinnerPrice, isNull);
    });

    test('backfills missing prices on an edited legacy day without replacing saved prices', () {
      final legacyDay = Day.fromMap({
        's': 'موقع باء',
        't': date.toIso8601String(),
        'b': 2,
        'l': 3,
        'd': 4,
        'e': 0,
        'bp': 9,
      });
      final currentContract = Site('موقع باء', 'عميل', 12, 23, 34);

      fillMissingMealPriceSnapshots(legacyDay, currentContract);

      expect(legacyDay.breakfastPrice, 9);
      expect(legacyDay.lunchPrice, 23);
      expect(legacyDay.dinnerPrice, 34);
      expect(dayRevenue(legacyDay, currentContract), 2 * 9 + 3 * 23 + 4 * 34);
    });

    test('does not overwrite any already captured prices during backfill', () {
      final day = Day(
        'موقع ألف',
        date,
        1,
        1,
        1,
        0,
        breakfastPrice: 10,
        lunchPrice: 20,
        dinnerPrice: 30,
      );
      fillMissingMealPriceSnapshots(day, Site('موقع ألف', 'عميل', 100, 200, 300));

      expect(day.breakfastPrice, 10);
      expect(day.lunchPrice, 20);
      expect(day.dinnerPrice, 30);
    });

    test('persists captured prices through the existing JSON backup format', () {
      final day = Day(
        'موقع جيم',
        date,
        5,
        6,
        7,
        0,
        id: 'meal-2026-11-29',
        breakfastPrice: 12.5,
        lunchPrice: 24,
        dinnerPrice: 36.5,
      );
      final restored = Day.fromMap(jsonDecode(jsonEncode(day.j())));
      final changedContract = Site('موقع جيم', 'عميل', 99, 99, 99);

      expect(restored.id, day.id);
      expect(restored.breakfastPrice, 12.5);
      expect(restored.lunchPrice, 24);
      expect(restored.dinnerPrice, 36.5);
      expect(dayRevenue(restored, changedContract), 5 * 12.5 + 6 * 24 + 7 * 36.5);
    });
  });
}
