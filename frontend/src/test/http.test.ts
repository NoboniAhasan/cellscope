import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import { http, httpApi } from '../services/http/httpApi';
import { TOKEN_KEY } from '../services/token';

let seen: AxiosRequestConfig[] = [];
let reply: (c: AxiosRequestConfig) => { status?: number; data: unknown } = () => ({ data: {} });
const original = http.defaults.adapter;

beforeEach(() => {
  seen = [];
  localStorage.clear();
  http.defaults.adapter = async (config) => {
    seen.push(config);
    const r = reply(config as AxiosRequestConfig);
    const res = { data: r.data, status: r.status ?? 200, statusText: 'OK', headers: {}, config } as AxiosResponse;
    if (res.status >= 400) throw Object.assign(new Error('fail'), { isAxiosError: true, response: res, config });
    return res;
  };
});
afterEach(() => {
  http.defaults.adapter = original;
});

describe('http adapter', () => {
  it('sends the bearer token and uses the contract routes', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt123');
    reply = () => ({ data: [] });
    await httpApi.listExperiments({ search: 'hela' });
    expect(seen[0].url).toBe('/experiments');
    expect(seen[0].params).toEqual({ search: 'hela' });
    expect(String(seen[0].headers?.Authorization ?? (seen[0].headers as { get?: (k: string) => unknown })?.get?.('Authorization'))).toContain('Bearer jwt123');
  });

  it('maps correction + review + export endpoints', async () => {
    reply = () => ({ data: { id: 9, annotatedImageUrl: '/files/9.png', maskUrl: '' } });
    const r = await httpApi.saveCorrection({ parentRunId: 5, deleteObjectIds: [1], addObjects: [], adjusted: [] });
    expect(seen[0].method).toBe('post');
    expect(seen[0].url).toBe('/analysis/5/corrections');
    expect(r.id).toBe(9);
    reply = () => ({ data: {} });
    await httpApi.sendForReview({ runId: 5, reviewerEmail: 'a@b.c' });
    expect(seen[1].url).toBe('/analysis/5/review');
    await httpApi.decide(3, { decision: 'approved' });
    expect(seen[2].url).toBe('/reviews/3/decision');
    await httpApi.exportCsv(5);
    expect(seen[3].url).toBe('/analysis/5/export/csv');
    expect(seen[3].responseType).toBe('blob');
  });

  it('turns FastAPI errors into ApiException with status and message', async () => {
    reply = () => ({ status: 403, data: { detail: 'Not your experiment' } });
    await expect(httpApi.getExperiment(1)).rejects.toMatchObject({ status: 403, message: 'Not your experiment' });
    reply = () => ({ status: 422, data: { detail: [{ msg: 'field required' }, { msg: 'bad email' }] } });
    await expect(httpApi.login({ email: 'x', password: '' })).rejects.toMatchObject({ status: 422, message: 'field required; bad email' });
  });

  it('health reports live mode', async () => {
    reply = () => ({ data: { status: 'ok', version: '0.1.0' } });
    expect(await httpApi.health()).toMatchObject({ mode: 'live', ok: true, version: '0.1.0' });
  });
});
