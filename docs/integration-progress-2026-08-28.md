# AnxietyWatch Wear — Integration Checkpoint

## Validado físicamente

- Galaxy Watch 7.
- Wear application identity compatible con Mobile.
- Mismo signing identity.
- Data Layer pairing request/identity.
- Persistent `wearable_installation_id`.
- Automatic reconnection.
- Mobile patient session preserved.
- Wear → Mobile telemetry transport confirmado.

## Implementado

- Terminal telemetry NACK.
- `REJECTED_PERMANENT`.
- Terminal batches fuera de retry.
- Debug-only selective telemetry sync.

## Baseline QA actual

- Total batches: 40.
- `CONFIRMED`: 11.
- `SENT`: 29.
- Readings: 462.
- Suspected `QUEUED`: 1.

No incluir IDs ni datos fisiológicos.

## Pendiente

- Terminal NACK físico.
- Historical recovery.
- Nuevo happy path telemetry.
- ACK-loss recovery.
- Suspected event test.
- SOS/cancel.
- Decisions.

## Importante

El debug selective sync existe solo para QA y no debe formar parte del comportamiento release.

Este branch es WIP.
