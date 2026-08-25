import { NativeModules } from 'react-native';
import {
  clearTokenSession,
  loadTokenSession,
  saveTokenSession,
} from '../src/access/tokenSession';

jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  RN.NativeModules.WearFog = {
    getAuth: jest.fn(),
    setAuth: jest.fn(),
    clearAuth: jest.fn(),
    getTokenAccessSession: jest.fn(),
    setTokenAccessSession: jest.fn().mockResolvedValue(true),
    clearTokenAccessSession: jest.fn().mockResolvedValue(true),
  };
  return RN;
});

const WearFog = NativeModules.WearFog as {
  getAuth: jest.Mock;
  setAuth: jest.Mock;
  clearAuth: jest.Mock;
  getTokenAccessSession: jest.Mock;
  setTokenAccessSession: jest.Mock;
  clearTokenAccessSession: jest.Mock;
};

const session = { code: 'AW-PATI-ENT0-0001', role: 'patient' as const };

beforeEach(() => jest.clearAllMocks());

test('guarda únicamente code y role en la sesión independiente', async () => {
  await saveTokenSession(session);

  expect(WearFog.setTokenAccessSession).toHaveBeenCalledWith(JSON.stringify(session));
  expect(WearFog.setAuth).not.toHaveBeenCalled();
});

test('recupera la sesión independiente', async () => {
  WearFog.getTokenAccessSession.mockResolvedValue(JSON.stringify(session));

  await expect(loadTokenSession()).resolves.toEqual(session);
  expect(WearFog.getAuth).not.toHaveBeenCalled();
});

test('elimina únicamente la sesión de acceso', async () => {
  await clearTokenSession();

  expect(WearFog.clearTokenAccessSession).toHaveBeenCalledTimes(1);
  expect(WearFog.clearAuth).not.toHaveBeenCalled();
});
