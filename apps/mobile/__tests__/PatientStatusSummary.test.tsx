import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import {
  AnxietyCard,
  HeartRateCard,
  PatientStatusSummary,
} from '../src/status/PatientStatusSummary';
import { createPatientStatusMockSource } from '../src/status/patientStatusMock';

async function renderSummary(mockCase: Parameters<typeof createPatientStatusMockSource>[0]) {
  let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <PatientStatusSummary source={createPatientStatusMockSource(mockCase)} />,
    );
  });

  return renderer!;
}

function textValues(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(Text).map(node => node.props.children);
}

function renderSync(element: React.ReactElement) {
  let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(element);
  });

  return renderer!;
}

describe('PatientStatusSummary', () => {
  test('BPM muestra valor correcto', () => {
    const renderer = renderSync(
      <HeartRateCard heartRate={{ bpm: 72 }} />,
    );

    expect(textValues(renderer)).toContain(72);
    expect(textValues(renderer)).toContain('BPM');
  });

  test('BPM ausente no muestra 0', () => {
    const renderer = renderSync(
      <HeartRateCard heartRate={{ bpm: null }} />,
    );
    const values = textValues(renderer);

    expect(values).toContain('--');
    expect(values).toContain('Sin lectura');
    expect(values).not.toContain(0);
  });

  test('ansiedad se representa correctamente', () => {
    const renderer = renderSync(
      <AnxietyCard anxiety={{ levelLabel: 'Ansiedad alta', score: 0.86 }} />,
    );

    expect(textValues(renderer)).toContain('Ansiedad alta');
    expect(textValues(renderer)).toContain('Score 0.86');
  });

  test('cambiar mock de ansiedad no cambia BPM', async () => {
    const lowAnxiety = await renderSummary('bpm-low-anxiety');
    const highAnxiety = await renderSummary('bpm-high-anxiety');

    expect(textValues(lowAnxiety)).toContain(72);
    expect(textValues(highAnxiety)).toContain(72);
    expect(textValues(lowAnxiety)).toContain('Ansiedad baja');
    expect(textValues(highAnxiety)).toContain('Ansiedad alta');
  });

  test('110 BPM puede convivir con ansiedad baja', async () => {
    const renderer = await renderSummary('bpm-high-low-anxiety');
    const values = textValues(renderer);

    expect(values).toContain(110);
    expect(values).toContain('Ansiedad baja');
  });

  test('cambiar mock de BPM no cambia ansiedad', async () => {
    const withBpm = await renderSummary('bpm-low-anxiety');
    const withoutBpm = await renderSummary('no-bpm-known-anxiety');

    expect(textValues(withBpm)).toContain(72);
    expect(textValues(withoutBpm)).toContain('--');
    expect(textValues(withBpm)).toContain('Ansiedad baja');
    expect(textValues(withoutBpm)).toContain('Ansiedad baja');
  });

  test('BPM disponible puede convivir con ansiedad desconocida', async () => {
    const renderer = await renderSummary('bpm-unknown-anxiety');
    const values = textValues(renderer);

    expect(values).toContain(88);
    expect(values).toContain('No disponible');
    expect(values).toContain('Sin clasificación');
  });

  test('muestra reloj sin conexión sin ocultar la última lectura reciente', async () => {
    const values = textValues(await renderSummary('offline-recent'));

    expect(values).toContain('Reloj sin conexión');
    expect(values).toContain('Última lectura: Hace 4 min');
    expect(values).toContain('Datos recientes');
  });

  test('muestra sincronización pendiente', async () => {
    expect(textValues(await renderSummary('pending-sync'))).toContain('Sincronización pendiente');
  });

  test('no infiere conectividad ni actualidad sin timestamp', async () => {
    const values = textValues(await renderSummary('unknown-connectivity'));

    expect(values).toContain('Estado del reloj desconocido');
    expect(values).toContain('Última lectura: Estado desconocido');
    expect(values).toContain('Estado desconocido');
  });

  test('distingue reloj no disponible de reloj sin conexión', async () => {
    expect(textValues(await renderSummary('watch-unavailable'))).toContain('Reloj no disponible');
  });
});
