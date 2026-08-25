import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  type LoadState,
} from '../src/ui/ScreenStates';

describe('ScreenStates', () => {
  test('ErrorState muestra el mensaje', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<ErrorState message="No hay conexion" />);
    });
    const tree = renderer!.root;

    expect(tree.findAllByType(Text).some(node => node.props.children === 'No hay conexion')).toBe(true);
  });

  test('ErrorState dispara onRetry', async () => {
    const onRetry = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <ErrorState message="Fallo la carga" onRetry={onRetry} />,
      );
    });
    const tree = renderer!.root;

    ReactTestRenderer.act(() => {
      tree.findByProps({ accessibilityRole: 'button' }).props.onPress();
    });

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('EmptyState muestra titulo y mensaje', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <EmptyState title="Sin historial" message="Aun no hay registros." />,
      );
    });
    const tree = renderer!.root;
    const textValues = tree.findAllByType(Text).map(node => node.props.children);

    expect(textValues).toContain('Sin historial');
    expect(textValues).toContain('Aun no hay registros.');
  });

  test('LoadingState muestra texto configurable', async () => {
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <LoadingState text="Cargando historial" />,
      );
    });
    const tree = renderer!.root;

    expect(tree.findAllByType(Text).some(node => node.props.children === 'Cargando historial')).toBe(true);
  });

  test('LoadState permite content refreshing sin mezclar estados', () => {
    const state: LoadState<string[]> = {
      status: 'content',
      data: [],
      refreshing: true,
    };

    expect(state.status).toBe('content');
    expect(state.refreshing).toBe(true);
  });
});
