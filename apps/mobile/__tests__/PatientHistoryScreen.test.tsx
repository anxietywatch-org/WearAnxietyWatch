import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { RefreshControl, Text } from 'react-native';
import { PatientHistoryScreen } from '../src/history/PatientHistoryScreen';
import type {
  PatientHistoryRecord,
  PatientHistorySource,
} from '../src/history/patientHistoryMock';

const records: PatientHistoryRecord[] = [
  {
    id: 'test-record-1',
    dateLabel: '25 ago 2026',
    timeLabel: '10:20',
    intensityLabel: 'Ansiedad leve',
    triggerLabel: 'Reunión',
    durationLabel: '8 min',
  },
];

function sourceWith(load: jest.Mock<Promise<PatientHistoryRecord[]>, []>): PatientHistorySource {
  return { load };
}

async function renderWithSource(source: PatientHistorySource) {
  let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<PatientHistoryScreen source={source} />);
  });

  return renderer!;
}

function textValues(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(Text).map(node => node.props.children);
}

describe('PatientHistoryScreen', () => {
  test('muestra loading inicial', () => {
    const load = jest.fn<Promise<PatientHistoryRecord[]>, []>(
      () => new Promise(() => {}),
    );
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <PatientHistoryScreen source={sourceWith(load)} />,
      );
    });

    expect(textValues(renderer!)).toContain('Cargando historial');
  });

  test('muestra registros cuando hay contenido', async () => {
    const load = jest.fn<Promise<PatientHistoryRecord[]>, []>(() =>
      Promise.resolve(records),
    );
    const renderer = await renderWithSource(sourceWith(load));
    const values = textValues(renderer);

    expect(values).toContain('25 ago 2026');
    expect(values).toContain('Ansiedad leve');
  });

  test('abre y cierra el detalle de un registro', async () => {
    const renderer = await renderWithSource(sourceWith(jest.fn(() => Promise.resolve(records))));

    await ReactTestRenderer.act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'Abrir registro 25 ago 2026' }).props.onPress();
    });

    expect(textValues(renderer)).toContain('Detalle del registro');
    expect(textValues(renderer)).toContain('Reunión');

    await ReactTestRenderer.act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'Volver al historial' }).props.onPress();
    });

    expect(textValues(renderer)).toContain('Historial');
  });

  test('muestra empty state cuando no hay registros', async () => {
    const load = jest.fn<Promise<PatientHistoryRecord[]>, []>(() =>
      Promise.resolve([]),
    );
    const renderer = await renderWithSource(sourceWith(load));

    expect(textValues(renderer)).toContain('Aún no tienes registros.');
  });

  test('muestra error cuando falla la fuente de datos', async () => {
    const load = jest.fn<Promise<PatientHistoryRecord[]>, []>(() =>
      Promise.reject(new Error('Historial no disponible')),
    );
    const renderer = await renderWithSource(sourceWith(load));

    expect(textValues(renderer)).toContain('Historial no disponible');
  });

  test('Reintentar ejecuta nuevamente la carga', async () => {
    const load = jest.fn<Promise<PatientHistoryRecord[]>, []>(() =>
      Promise.reject(new Error('Historial no disponible')),
    );
    const renderer = await renderWithSource(sourceWith(load));

    await ReactTestRenderer.act(async () => {
      renderer.root.findByProps({ accessibilityRole: 'button' }).props.onPress();
    });

    expect(load).toHaveBeenCalledTimes(2);
  });

  test('pull-to-refresh ejecuta la carga sin desmontar contenido', async () => {
    const load = jest.fn<Promise<PatientHistoryRecord[]>, []>(() =>
      Promise.resolve(records),
    );
    const renderer = await renderWithSource(sourceWith(load));

    await ReactTestRenderer.act(async () => {
      renderer.root.findByType(RefreshControl).props.onRefresh();
    });

    expect(load).toHaveBeenCalledTimes(2);
    expect(textValues(renderer)).toContain('25 ago 2026');
  });
});
