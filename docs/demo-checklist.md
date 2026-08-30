# Monday Demo Checklist

## Target

Three to five minutes showing automatic monitoring and the validated delivery path.

## Before The Demo

- Charge the phone.
- Charge the Galaxy Watch.
- Confirm Bluetooth and the Wear companion connection.
- Confirm Wi-Fi is available.
- Confirm the backend is accessible.
- Confirm pairing and trusted state are preserved.
- Do not update APKs.
- Do not run `git pull`.
- Do not install new builds.
- Do not clear application data.
- Do not unpair the watch.

## Demo Flow

1. Show Mobile open with the active patient session.
2. Show Manage Watch with the watch linked.
3. Show Galaxy Watch with AnxietyWatch open.
4. Explain that the user does not press Start.
5. If QA left monitoring stopped, rearm the trusted automatic state using the approved QA procedure before the demo.
6. Show monitoring active automatically.
7. Show real BPM/heart-rate data.
8. Wait for visible synchronization evidence.
9. Show the connected/synchronized status available in the UI.
10. Explain the path: Wear -> Mobile -> Backend -> ACK.
11. Do not open databases or logs unless requested by the professor.

## Fallback

If the network or backend is slow:

- Show the working Mobile and Wear UI.
- Show real heart-rate data.
- Explain that the physical HTTP 202 and ACK flow was already validated.
- Do not change configuration or reinstall during the demo.
