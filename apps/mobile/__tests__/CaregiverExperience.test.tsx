import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { CaregiverExperience } from '../src/caregiver/CaregiverExperience';

describe('CaregiverExperience', () => {
  test('cada destino de cuidador selecciona su pantalla', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<CaregiverExperience onExit={jest.fn()} />);
    });

    for (const label of ['Pacientes', 'Alertas', 'Perfil', 'Resumen']) {
      await ReactTestRenderer.act(async () => {
        renderer!.root.findByProps({ accessibilityLabel: `Abrir ${label}` }).props.onPress();
      });
      expect(
        renderer!.root.findByProps({ accessibilityLabel: `Abrir ${label}` }).props.accessibilityState.selected,
      ).toBe(true);
    }
  });

  test('desvincular solicita salir de la experiencia', async () => {
    const onExit = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<CaregiverExperience onExit={onExit} />);
    });

    renderer!.root.findByProps({ accessibilityLabel: 'Desvincular' }).props.onPress();

    expect(onExit).toHaveBeenCalledTimes(1);
  });
});
