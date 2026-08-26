import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import App from '../App';

const mockLoadTokenSession = jest.fn();

jest.mock('../src/fog/fogNode', () => ({
  fogNode: {
    subscribe: () => () => {},
    start: () => Promise.resolve(),
    stop: () => {},
  },
}));

jest.mock('../src/access/tokenSession', () => ({
  clearTokenSession: jest.fn(),
  loadTokenSession: (...args: unknown[]) => mockLoadTokenSession(...args),
  saveTokenSession: jest.fn(),
}));

function textValues(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(Text).map(node => node.props.children);
}

describe('App routing by token role', () => {
  afterEach(() => jest.clearAllMocks());

  test('opens patient experience for a patient token session', async () => {
    mockLoadTokenSession.mockResolvedValue({ code: 'AW-PATI-ENT0-0001', role: 'patient' });
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
      await Promise.resolve();
    });

    expect(textValues(renderer!)).toContain('Tu bienestar');
  });

  test('opens caregiver experience for a caregiver token session', async () => {
    mockLoadTokenSession.mockResolvedValue({ code: 'AW-CARE-GIVE-0001', role: 'caregiver' });
    let renderer: ReactTestRenderer.ReactTestRenderer | null = null;

    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<App />);
      await Promise.resolve();
    });

    expect(textValues(renderer!)).toContain('Tu red de cuidado');
    expect(textValues(renderer!)).not.toContain('Tu bienestar');
  });
});
