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

    const backButton = renderer!.root.findByProps({ accessibilityLabel: 'Volver' });
    ReactTestRenderer.act(() => {
      backButton.props.onPress();
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
