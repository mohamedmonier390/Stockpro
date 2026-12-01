import 'package:flutter_test/flutter_test.dart';
import 'package:stockpro/main.dart';

void main() {
  group('historical site issue cost', () {
    final date = DateTime(2026, 12, 1);

    test('uses each movement saved unit cost when calculating actual issue cost', () {
      final movements = [
        Movement('زيت', 'صرف', 2, 'صرف للموقع', date, 'مخزن الموقع', '', 20),
        Movement('زيت', 'صرف', 3, 'صرف للموقع', date, 'مخزن الموقع', '', 25),
      ];

      final actualIssueCost = movements.fold<double>(
        0,
        (sum, movement) => sum + movementValue(movement, 999),
      );

      expect(actualIssueCost, 115);
      expect(
        siteIssueCostVariance(
          actualIssueCost: actualIssueCost,
          expectedQuantity: 4,
          currentUnitCost: 30,
        ),
        -5,
      );
    });

    test('uses current item cost only when a legacy movement has no saved unit cost', () {
      final legacyMovement = Movement(
        'سكر',
        'صرف',
        3,
        'صرف للموقع',
        date,
        'مخزن الموقع',
      );

      expect(movementValue(legacyMovement, 18), 54);
    });

    test('reports positive cost variance when actual issue cost exceeds expected cost', () {
      expect(
        siteIssueCostVariance(
          actualIssueCost: 90,
          expectedQuantity: 4,
          currentUnitCost: 20,
        ),
        10,
      );
    });

    test('does not invent actual cost when no manual issue exists', () {
      expect(
        siteIssueCostVariance(
          actualIssueCost: 0,
          expectedQuantity: 2,
          currentUnitCost: 12.5,
        ),
        -25,
      );
    });
  });
}
