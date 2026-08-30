# Architecture Summary

## Delivery Path

```text
Galaxy Watch sensors
        |
        v
Wear app
        |
        v
Data Layer
        |
        v
Mobile Fog/Edge
        |
        v
Room durable outbox
        |
        v
HTTPS backend
        |
        v
ACK
        |
        v
Mobile
        |
        v
Data Layer
        |
        v
Wear CONFIRMED
```

## Responsibilities

- Wear acquires and aggregates sensor readings.
- Wear does not make direct HTTP requests to the backend.
- Mobile acts as the Fog/Edge node and owns the durable Room outbox.
- Mobile sends HTTPS requests to the backend.
- ACK is sent only after the backend result is accepted or is a valid duplicate.
- ACK returns through the Data Layer and marks the Wear batch `CONFIRMED`.
- Durable states preserve delivery across retries and process restarts.

## Authorization

Pairing and trust are required before automatic monitoring starts. The trusted Mobile source is persisted and is checked by the central monitoring guard.

```text
fresh/unpaired
    -> monitoring OFF
pairing request
    -> monitoring OFF
identity
    -> monitoring OFF
pairing confirm + trusted source
    -> automatic monitoring ON
paired process/app restart
    -> automatic monitoring ON
paired boot
    -> automatic monitoring ON
unpair
    -> monitoring OFF
```

The patient does not need to press Start, and there is no manual data-send action in the normal product flow.

## Delivery Guarantees

- Wear-to-Mobile transport uses the Data Layer, not direct HTTP.
- Room persists the Mobile delivery state.
- Stable batch identity supports idempotent delivery.
- ACK source validation requires the trusted Mobile node.
- Permanent failures terminate without duplicate HTTP retry.
