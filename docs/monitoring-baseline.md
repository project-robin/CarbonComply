# Monitoring and Alerting Baseline

Implemented for Phase 4 Item 1.

## Event Source
- Table: `monitoringEvents` (`convex/schema.ts`)
- Writer helper: `recordMonitoringEvent` (`convex/monitoring.ts`)
- Instrumented flows:
  - `organizations.getOrCreateCurrent` for `auth.success` and `auth.failure`
  - `reports.create` for report create success/failure/latency
  - `reports.generateCBAMXML` for report generation success/failure/latency
  - `reports.generateExcelData` for report generation success/failure/latency

## Metrics Window
- `getOperationalOverview` computes metrics for:
  - Last 5 minutes: auth failures
  - Last 15 minutes: report failures, report successes, report error rate, report p50/p95 latency

## Alerts (active when threshold crossed)
- `auth_failures_spike`: auth failures in last 5m >= 3
- `report_failures_spike`: report failures in last 15m >= 3
- `report_error_rate`: report error rate in last 15m >= 15%
- `report_latency_p95`: report p95 latency in last 15m >= 2500ms

## Queries
- `monitoring.getOperationalOverview`
- `monitoring.listRecentEvents`
