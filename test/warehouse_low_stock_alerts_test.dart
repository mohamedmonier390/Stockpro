import 'package:flutter_test/flutter_test.dart';
import 'package:stockpro/main.dart';

void main() {
  group('warehouse-specific low-stock alerts', () {
    final oil = Item('زيت', 'OIL-01', 'كجم', 20, 100, 5);
    final main = Warehouse('المخزن الرئيسي', 'كل الشركة', '', true);
    final siteA = Warehouse('مخزن موقع ألف', 'موقع ألف', '', false);
    final siteB = Warehouse('مخزن موقع باء', 'موقع باء', '', false);
    final siteC = Warehouse('مخزن موقع جيم', 'موقع جيم', '', false);

    test('detects a site shortage even when the combined stock is above minimum', () {
      final balances = {
        main.name: {'زيت': 100.0},
        siteA.name: {'زيت': 2.0},
      };

      final combined = balances.values.fold<double>(
        0,
        (sum, warehouseBalances) => sum + (warehouseBalances['زيت'] ?? 0),
      );
      final alerts = findLowStockAlerts(
        items: [oil],
        warehouses: [main, siteA],
        stockBalances: balances,
      );

      expect(combined, greaterThan(oil.min));
      expect(alerts, hasLength(1));
      expect(alerts.single.warehouse.name, siteA.name);
      expect(alerts.single.quantity, 2);
    });

    test('treats an explicitly tracked zero or minimum balance as an alert', () {
      final alerts = findLowStockAlerts(
        items: [oil],
        warehouses: [main, siteA, siteB, siteC],
        stockBalances: {
          main.name: {'زيت': 20.0},
          siteA.name: {'زيت': 0.0},
          siteB.name: {'زيت': 5.0},
          siteC.name: {'زيت': 6.0},
        },
      );

      expect(
        alerts.map((alert) => alert.warehouse.name).toList(),
        [siteA.name, siteB.name],
      );
      expect(alerts.map((alert) => alert.quantity).toList(), [0, 5]);
    });

    test('does not flag an item that has never been tracked in a warehouse', () {
      final alerts = findLowStockAlerts(
        items: [oil],
        warehouses: [siteA],
        stockBalances: {
          main.name: {'زيت': 100.0},
        },
      );

      expect(alerts, isEmpty);
    });

    test('only evaluates warehouses supplied by the caller', () {
      final alerts = findLowStockAlerts(
        items: [oil],
        warehouses: [siteA],
        stockBalances: {
          main.name: {'زيت': 0.0},
          siteA.name: {'زيت': 1.0},
        },
      );

      expect(alerts, hasLength(1));
      expect(alerts.single.warehouse.name, siteA.name);
    });
  });
}
