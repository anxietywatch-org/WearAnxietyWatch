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
});
