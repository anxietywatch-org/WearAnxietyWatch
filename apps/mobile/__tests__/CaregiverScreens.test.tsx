import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { RefreshControl, Text } from 'react-native';
import { CaregiverAlertsScreen } from '../src/caregiver/CaregiverAlertsScreen';
import { CaregiverDashboardScreen } from '../src/caregiver/CaregiverDashboardScreen';
import { CaregiverPatientsScreen } from '../src/caregiver/CaregiverPatientsScreen';
import { CaregiverProfileScreen } from '../src/caregiver/CaregiverProfileScreen';
import type { CaregiverDataSource } from '../src/caregiver/caregiverSource';

const source: CaregiverDataSource = {
  loadPatients: jest.fn(async () => [{
    id: 'patient-1',
    displayName: 'Ana García',
    latestHeartRate: 78,
    anxietyStatus: 'Estable',
    lastUpdate: 'Hace 2 min',
    alertStatus: null,
  }]),
  loadAlerts: jest.fn(async () => [{
    id: 'alert-1',
    patientId: 'patient-1',
    patientName: 'Ana García',
    title: 'Revisión pendiente',
    status: 'Pendiente',
    occurredAt: 'Hoy, 10:00',
    detail: 'Detalle disponible.',
  }]),
  loadEvents: jest.fn(async () => [{
    id: 'event-1',
    patientId: 'patient-1',
    dateLabel: 'Hoy',
    timeLabel: '10:00',
    status: 'Registrado',
    heartRate: 78,
    anxietyStatus: 'Estable',
  }]),
};

function textValues(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(Text).map(node => node.props.children);
}

describe('Caregiver screens', () => {
  test('dashboard muestra resumen y datos provenientes del source', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <CaregiverDashboardScreen onOpenAlerts={jest.fn()} onOpenPatients={jest.fn()} source={source} />,
      );
    });

    expect(textValues(renderer!)).toContain('Buenos días');
    expect(textValues(renderer!)).toContain('Ana García');
    expect(textValues(renderer!)).toContain(1);
  });

  test('cuidador distingue datos recientes, antiguos y desconocidos', async () => {
    const renderDashboard = async (lastUpdateAt?: string) => {
      let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
      await ReactTestRenderer.act(async () => {
        renderer = ReactTestRenderer.create(
          <CaregiverDashboardScreen
            onOpenAlerts={jest.fn()}
            onOpenPatients={jest.fn()}
            source={{
              ...source,
              loadPatients: jest.fn(async () => [{
                id: 'patient-freshness',
                displayName: 'Paciente',
                latestHeartRate: 80,
                anxietyStatus: 'Estable',
                lastUpdate: 'Hace un momento',
                lastUpdateAt,
                alertStatus: null,
              }]),
            }}
          />,
        );
      });
      return textValues(renderer!);
    };

    expect(await renderDashboard(new Date(Date.now() - 2 * 60 * 1000).toISOString())).toContain('Datos recientes');
    expect(await renderDashboard(new Date(Date.now() - 60 * 60 * 1000).toISOString())).toContain('Datos antiguos');
    expect(await renderDashboard()).toContain('Estado desconocido');
  });

  test('pacientes abre detalle con eventos y alertas', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<CaregiverPatientsScreen source={source} />);
    });
    await ReactTestRenderer.act(async () => {
      renderer!.root.findByProps({ accessibilityLabel: 'Abrir paciente Ana García' }).props.onPress();
      await Promise.resolve();
    });

    expect(textValues(renderer!)).toContain('Ana García');
    expect(textValues(renderer!)).toContain('Eventos recientes');
    expect(textValues(renderer!).some(value => Array.isArray(value) && value.includes('Revisión pendiente'))).toBe(true);
  });

  test('alertas abre detalle', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<CaregiverAlertsScreen source={source} />);
    });
    await ReactTestRenderer.act(async () => {
      renderer!.root.findByProps({ accessibilityLabel: 'Abrir alerta alert-1' }).props.onPress();
    });

    expect(textValues(renderer!)).toContain('Detalle disponible.');
    expect(textValues(renderer!)).toContain('Ana García');
  });

  test('pacientes soporta empty y error', async () => {
    const emptySource = { ...source, loadPatients: jest.fn(async () => []) };
    let emptyRenderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      emptyRenderer = ReactTestRenderer.create(<CaregiverPatientsScreen source={emptySource} />);
    });
    expect(textValues(emptyRenderer!)).toContain('No hay pacientes vinculados.');

    const errorSource = { ...source, loadPatients: jest.fn(async () => { throw new Error('Pacientes no disponibles'); }) };
    let errorRenderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      errorRenderer = ReactTestRenderer.create(<CaregiverPatientsScreen source={errorSource} />);
    });
    expect(textValues(errorRenderer!)).toContain('Pacientes no disponibles');
  });

  test('pacientes conserva pull-to-refresh', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<CaregiverPatientsScreen source={source} />);
    });
    await ReactTestRenderer.act(async () => {
      renderer!.root.findByType(RefreshControl).props.onRefresh();
    });
    expect(source.loadPatients).toHaveBeenCalled();
  });

  test('alertas soporta empty y error', async () => {
    const emptySource = { ...source, loadAlerts: jest.fn(async () => []) };
    let emptyRenderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      emptyRenderer = ReactTestRenderer.create(<CaregiverAlertsScreen source={emptySource} />);
    });
    expect(textValues(emptyRenderer!)).toContain('No hay alertas.');

    const errorSource = { ...source, loadAlerts: jest.fn(async () => { throw new Error('Alertas no disponibles'); }) };
    let errorRenderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      errorRenderer = ReactTestRenderer.create(<CaregiverAlertsScreen source={errorSource} />);
    });
    expect(textValues(errorRenderer!)).toContain('Alertas no disponibles');
  });

  test('perfil cuidador reutiliza el perfil local con rol y desvinculación', async () => {
    const onUnlink = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <CaregiverProfileScreen
          onUnlink={onUnlink}
          source={{ load: async () => ({ fullName: 'Ana García', email: 'ana@example.com' }) }}
        />,
      );
    });
    expect(textValues(renderer!)).toContain('Cuidador');
    expect(textValues(renderer!)).toContain('Ana García');
    renderer!.root.findByProps({ accessibilityLabel: 'Desvincular' }).props.onPress();
    expect(onUnlink).toHaveBeenCalledTimes(1);
  });
});
