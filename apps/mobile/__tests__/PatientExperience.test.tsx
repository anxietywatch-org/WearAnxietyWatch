import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import { PatientExperience } from '../src/patient/PatientExperience';

describe('PatientExperience', () => {
  test('permite abrir Historial y volver al resumen', async () => {
    const onBack = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<PatientExperience onBack={onBack} />);
    });

    const historyTab = renderer!.root.findByProps({
      accessibilityLabel: 'Abrir Historial',
    });
    await ReactTestRenderer.act(async () => {
      historyTab!.props.onPress();
    });

    expect(
      renderer!.root.findAllByType(Text).some(node => node.props.children === 'Historial'),
    ).toBe(true);

    const backButton = renderer!.root.findByProps({ accessibilityLabel: 'Desvincular' });
    ReactTestRenderer.act(() => {
      backButton.props.onPress();
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test('cada destino de paciente selecciona su pantalla', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<PatientExperience onBack={jest.fn()} />);
    });

    for (const label of ['Historial', 'Perfil', 'Resumen']) {
      await ReactTestRenderer.act(async () => {
        renderer!.root.findByProps({ accessibilityLabel: `Abrir ${label}` }).props.onPress();
      });
      expect(
        renderer!.root.findByProps({ accessibilityLabel: `Abrir ${label}` }).props.accessibilityState.selected,
      ).toBe(true);
    }
  });

  test('flujo paciente: resumen, historial, perfil y desvinculación', async () => {
    const onBack = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<PatientExperience onBack={onBack} />);
    });

    await ReactTestRenderer.act(async () => {
      renderer!.root.findByProps({ accessibilityLabel: 'Ver historial' }).props.onPress();
    });
    expect(renderer!.root.findAllByType(Text).some(node => node.props.children === 'Historial')).toBe(true);

    await ReactTestRenderer.act(async () => {
      renderer!.root.findByProps({ accessibilityLabel: 'Abrir Perfil' }).props.onPress();
    });
    expect(renderer!.root.findAllByType(Text).some(node => node.props.children === 'Perfil')).toBe(true);

    const unlinkButtons = renderer!.root
      .findAllByProps({ accessibilityLabel: 'Desvincular' })
      .filter(button => typeof button.props.onPress === 'function');
    await ReactTestRenderer.act(async () => {
      unlinkButtons[unlinkButtons.length - 1].props.onPress();
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
