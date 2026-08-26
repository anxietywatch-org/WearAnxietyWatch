import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
} from 'react-native';
import { TokenEntryScreen } from '../src/access/TokenEntryScreen';
import type { TokenAccessSource } from '../src/access/tokenAccessSource';

function renderScreen(source: TokenAccessSource) {
  let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <TokenEntryScreen onSuccess={jest.fn()} source={source} />,
    );
  });
  return renderer!;
}

function textValues(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(Text).map(node => node.props.children);
}

describe('TokenEntryScreen', () => {
  test('renderiza la entrada de token', () => {
    const renderer = renderScreen({ validateToken: jest.fn() });
    expect(textValues(renderer)).toContain('Bienvenido a tu espacio de calma.');
    expect(renderer.root.findByProps({ accessibilityLabel: 'Continuar' })).toBeTruthy();
  });

  test('mantiene el formulario preparado para teclado y desplazamiento', () => {
    const renderer = renderScreen({ validateToken: jest.fn() });

    expect(renderer.root.findByType(KeyboardAvoidingView)).toBeTruthy();
    expect(renderer.root.findByType(ScrollView).props.keyboardShouldPersistTaps).toBe('handled');
    expect(renderer.root.findByType(TextInput).props.returnKeyType).toBe('done');
  });

  test('no continúa con código vacío', () => {
    const source = { validateToken: jest.fn() };
    const renderer = renderScreen(source);

    const button = renderer.root.findByProps({ accessibilityLabel: 'Continuar' });
    expect(button.props.disabled).toBe(true);

    ReactTestRenderer.act(() => {
      button.props.onPress();
    });

    expect(source.validateToken).not.toHaveBeenCalled();
    expect(textValues(renderer)).toContain('Escribe tu token de vinculación para continuar.');
  });

  test('deshabilita continuar con código incompleto', () => {
    const renderer = renderScreen({ validateToken: jest.fn() });

    ReactTestRenderer.act(() => {
      renderer.root.findByType(TextInput).props.onChangeText('AW-123');
    });

    expect(renderer.root.findByProps({ accessibilityLabel: 'Continuar' }).props.disabled).toBe(true);
    expect(textValues(renderer)).toContain('Formato: AW-XXXX-XXXX-XXXX');
  });

  test('muestra loading mientras valida', async () => {
    let resolve: ((value: { code: string; role: 'patient' }) => void) | undefined;
    const source = {
      validateToken: jest.fn(
        () => new Promise<{ code: string; role: 'patient' }>(done => (resolve = done)),
      ),
    };
    const renderer = renderScreen(source);

    await ReactTestRenderer.act(async () => {
      renderer.root.findByType(TextInput).props.onChangeText('AW-PATI-ENT0-0001');
    });
    await ReactTestRenderer.act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'Continuar' }).props.onPress();
      await Promise.resolve();
    });

    expect(renderer.root.findByType(ActivityIndicator)).toBeTruthy();
    await ReactTestRenderer.act(async () => {
      resolve!({ code: 'AW-PATI-ENT0-0001', role: 'patient' });
      await Promise.resolve();
    });
  });

  test('muestra error cuando el token es inválido', async () => {
    const renderer = renderScreen({
      validateToken: jest.fn(() => Promise.reject(new Error('Token inválido'))),
    });

    await ReactTestRenderer.act(async () => {
      const input = renderer.root.findByType(TextInput);
      input.props.onChangeText('AW-XXXX-XXXX-XXXX');
    });
    await ReactTestRenderer.act(async () => {
      renderer.root.findByProps({ accessibilityLabel: 'Continuar' }).props.onPress();
      await Promise.resolve();
    });

    expect(textValues(renderer)).toContain('Token inválido');
  });

  test('muestra éxito y devuelve el rol validado', async () => {
    jest.useFakeTimers();
    const onSuccess = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <TokenEntryScreen
          onSuccess={onSuccess}
          source={{
            validateToken: jest.fn(() =>
              Promise.resolve({ code: 'AW-PATI-ENT0-0001', role: 'patient' as const }),
            ),
          }}
        />,
      );
    });

    await ReactTestRenderer.act(async () => {
      const input = renderer!.root.findByType(TextInput);
      input.props.onChangeText('AW-PATI-ENT0-0001');
    });
    await ReactTestRenderer.act(async () => {
      renderer!.root.findByProps({ accessibilityLabel: 'Continuar' }).props.onPress();
      await Promise.resolve();
    });
    expect(textValues(renderer!)).toContain('Token reconocido. Preparando tu experiencia…');

    await ReactTestRenderer.act(async () => {
      jest.advanceTimersByTime(350);
    });
    expect(onSuccess).toHaveBeenCalledWith({ code: 'AW-PATI-ENT0-0001', role: 'patient' });
    jest.useRealTimers();
  });

  test('envía el token normalizado al confirmar desde el teclado', async () => {
    const source = {
      validateToken: jest.fn(() =>
        Promise.resolve({ code: 'AW-PATI-ENT0-0001', role: 'patient' as const }),
      ),
    };
    const renderer = renderScreen(source);

    await ReactTestRenderer.act(async () => {
      renderer.root.findByType(TextInput).props.onChangeText(' aw-pati-ent0-0001 ');
    });
    await ReactTestRenderer.act(async () => {
      const input = renderer.root.findByType(TextInput);
      input.props.onSubmitEditing();
      await Promise.resolve();
    });

    expect(source.validateToken).toHaveBeenCalledWith('AW-PATI-ENT0-0001');
  });

  test('devuelve el rol caregiver sin cambiar la fuente de acceso', async () => {
    const onSuccess = jest.fn();
    const source = {
      validateToken: jest.fn(() =>
        Promise.resolve({ code: 'AW-CARE-GIVE-0001', role: 'caregiver' as const }),
      ),
    };
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <TokenEntryScreen onSuccess={onSuccess} source={source} />,
      );
    });

    await ReactTestRenderer.act(async () => {
      renderer!.root.findByType(TextInput).props.onChangeText('AW-CARE-GIVE-0001');
    });
    await ReactTestRenderer.act(async () => {
      renderer!.root.findByProps({ accessibilityLabel: 'Continuar' }).props.onPress();
      await Promise.resolve();
    });

    expect(source.validateToken).toHaveBeenCalledWith('AW-CARE-GIVE-0001');
    expect(textValues(renderer!)).toContain('Token reconocido. Preparando tu experiencia…');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
