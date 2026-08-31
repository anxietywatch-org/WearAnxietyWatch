import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import { PatientProfileScreen } from '../src/profile/PatientProfileScreen';
import type { PatientProfileData, PatientProfileSource } from '../src/profile/patientProfileSource';

function sourceWith(load: jest.Mock<Promise<PatientProfileData | null>, []>): PatientProfileSource {
  return { load };
}

async function renderWithSource(source: PatientProfileSource) {
  let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<PatientProfileScreen source={source} />);
  });

  return renderer!;
}

function textValues(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(Text).map(node => node.props.children);
}

describe('PatientProfileScreen', () => {
  test('muestra perfil completo desde datos locales', async () => {
    const load = jest.fn<Promise<PatientProfileData | null>, []>(() =>
      Promise.resolve({
        fullName: 'Ana Paciente',
        email: 'ana@example.com',
        planId: 'free',
        emailVerified: true,
      }),
    );
    const renderer = await renderWithSource(sourceWith(load));
    const values = textValues(renderer);

    expect(values).toContain('Ana Paciente');
    expect(values).toContain('ana@example.com');
    expect(values).toContain('free');
    expect(values).toContain('Sí');
  });

  test('muestra placeholders para perfil parcial', async () => {
    const load = jest.fn<Promise<PatientProfileData | null>, []>(() =>
      Promise.resolve({ email: 'ana@example.com' }),
    );
    const renderer = await renderWithSource(sourceWith(load));
    const values = textValues(renderer);

    expect(values).toContain('ana@example.com');
    expect(values.filter(value => value === 'No disponible')).toHaveLength(3);
  });

  test('muestra estado vacío cuando no hay perfil persistido', async () => {
    const load = jest.fn<Promise<PatientProfileData | null>, []>(() =>
      Promise.resolve(null),
    );
    const renderer = await renderWithSource(sourceWith(load));

    expect(textValues(renderer)).toContain('No hay perfil local disponible.');
  });

  test('muestra error y Reintentar vuelve a cargar', async () => {
    const load = jest.fn<Promise<PatientProfileData | null>, []>(() =>
      Promise.reject(new Error('Perfil local no disponible')),
    );
    const renderer = await renderWithSource(sourceWith(load));

    expect(textValues(renderer)).toContain('Perfil local no disponible');

    await ReactTestRenderer.act(async () => {
      renderer.root.findByProps({ accessibilityRole: 'button' }).props.onPress();
    });

    expect(load).toHaveBeenCalledTimes(2);
  });
});
