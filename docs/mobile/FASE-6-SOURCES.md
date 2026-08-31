# Fase 6: Sources Frontend

La capa de interfaz móvil sigue esta dirección:

```text
Screen -> hook -> Source interface -> mock/persisted source
```

Las pantallas no importan implementaciones mock ni realizan HTTP. Los hooks seleccionan el source por defecto y exponen estados de carga, error, vacío, contenido y refresh cuando aplica.

## Handoff

| Pantalla | Source actual | Futura implementación real |
| --- | --- | --- |
| `TokenEntryScreen` | `tokenAccessMockSource` vía `useTokenAccess` | `TokenAccessApiSource` o adaptador de identidad/token |
| `PatientHistoryScreen` | `patientHistoryMockSource` vía `usePatientHistory` | `PatientHistoryApiSource` |
| `PatientProfileScreen` | `persistedPatientProfileSource` vía `usePatientProfile` | `PatientProfileApiSource` combinado con sesión local |
| `PatientStatusSummary` | `patientStatusMockSource` vía `usePatientStatus` | `PatientStatusApiSource` o fuente local fog |
| `CaregiverDashboardScreen` | `caregiverMockSource` vía `useCaregiverDashboard` | `CaregiverDashboardApiSource` compuesto de pacientes y alertas |
| `CaregiverPatientsScreen` | `caregiverMockSource` vía `useCaregiverPatients` | `CaregiverPatientsApiSource` |
| `CaregiverAlertsScreen` | `caregiverMockSource` vía `useCaregiverAlerts` | `CaregiverAlertsApiSource` |

## Contracts

- `TokenAccessSource`: valida un token y devuelve su rol.
- `PatientHistorySource`: carga registros del historial.
- `PatientProfileSource`: carga el perfil local o remoto.
- `PatientStatusSource`: carga el snapshot de frecuencia y estado.
- `CaregiverPatientsSource`: carga pacientes vinculados.
- `CaregiverAlertsSource`: carga alertas del cuidador.
- `CaregiverEventsSource`: carga eventos de un paciente; forma parte de `CaregiverDataSource`.

Los mocks viven únicamente en módulos `*MockSource` y no contienen dependencias de red. Las futuras implementaciones pueden sustituirse mediante las props `source` de las pantallas raíz o mediante la composición de los hooks.
