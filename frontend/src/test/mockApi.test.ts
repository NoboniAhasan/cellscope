import { beforeEach, describe, expect, it } from 'vitest';
import { mockApi as api } from '../services/mock/mockApi';
import { DEMO_RESEARCHER, DEMO_REVIEWER, getDb, initDb, nextId, resetDb } from '../services/mock/db';
import { TOKEN_KEY } from '../services/api';
import { defaultParameters } from '../lib/presets';
import { ellipseContour, measureContour } from '../lib/geometry';
import type { AnalysisRun } from '../types';

const as = async (c: { email: string; password: string }) => {
  const r = await api.login(c);
  localStorage.setItem(TOKEN_KEY, r.token);
  return r.user;
};

/** Create an experiment with a hand-made run (no image needed). */
async function seedRun() {
  await as(DEMO_RESEARCHER);
  const exp = await api.createExperiment({ title: 'Test experiment' });
  const d = getDb();
  const fileId = nextId('file');
  d.files.push({ id: fileId, experimentId: exp.id, filename: 'a.png', fileType: 'image/png', width: 500, height: 400, sizeBytes: 10, originalUrl: '', uploadedAt: new Date().toISOString() });
  const runId = nextId('run');
  const run: AnalysisRun = {
    id: runId, experimentId: exp.id, fileId, version: 1, kind: 'automated', status: 'completed',
    parameters: defaultParameters('fluorescence'), algorithmVersion: 't', objectCount: 3,
    annotatedImageUrl: '', maskUrl: '', createdAt: new Date().toISOString(), createdBy: 1, isDemo: true,
  };
  d.runs.push(run);
  d.measurements[runId] = [1, 2, 3].map((i) => measureContour(i, runId, ellipseContour(i * 60, 100, 15, 15), 'automated'));
  d.quality[runId] = [];
  return { exp, run };
}

beforeEach(async () => {
  localStorage.clear();
  await initDb();
  await resetDb();
});

describe('auth', () => {
  it('rejects duplicate emails and wrong passwords', async () => {
    await expect(api.register({ name: 'X', email: DEMO_RESEARCHER.email, password: 'secret1', role: 'researcher' })).rejects.toMatchObject({ status: 409 });
    await expect(api.login({ email: DEMO_RESEARCHER.email, password: 'nope' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });
  it('me() requires a token', async () => {
    await expect(api.me()).rejects.toMatchObject({ status: 401 });
  });
});

describe('roles & access', () => {
  it('reviewers cannot create experiments', async () => {
    await as(DEMO_REVIEWER);
    await expect(api.createExperiment({ title: 'Nope' })).rejects.toMatchObject({ status: 403 });
  });

  it('reviewer sees only assigned experiments; unassigned access is 403', async () => {
    const { exp, run } = await seedRun();
    await as(DEMO_REVIEWER);
    expect(await api.listExperiments()).toHaveLength(0);
    await expect(api.getExperiment(exp.id)).rejects.toMatchObject({ status: 403 });
    await expect(api.getMeasurements(run.id)).rejects.toMatchObject({ status: 403 });

    await as(DEMO_RESEARCHER);
    await api.sendForReview({ runId: run.id, reviewerEmail: DEMO_REVIEWER.email });

    await as(DEMO_REVIEWER);
    expect((await api.listExperiments()).map((e) => e.id)).toEqual([exp.id]);
    expect(await api.getMeasurements(run.id)).toHaveLength(3);
  });

  it('send for review fails for unknown reviewers', async () => {
    const { run } = await seedRun();
    await expect(api.sendForReview({ runId: run.id, reviewerEmail: 'ghost@nowhere.dev' })).rejects.toMatchObject({ code: 'REVIEWER_NOT_FOUND' });
  });

  it('reviewer cannot edit the source analysis', async () => {
    const { run } = await seedRun();
    await api.sendForReview({ runId: run.id, reviewerEmail: DEMO_REVIEWER.email });
    await as(DEMO_REVIEWER);
    await expect(api.saveCorrection({ parentRunId: run.id, deleteObjectIds: [1], addObjects: [], adjusted: [] })).rejects.toMatchObject({ status: 403 });
  });
});

describe('versioning', () => {
  it('corrections create a new version and leave the original untouched', async () => {
    const { exp, run } = await seedRun();
    const before = JSON.stringify(await api.getMeasurements(run.id));

    const v2 = await api.saveCorrection({
      parentRunId: run.id,
      deleteObjectIds: [1, 2],
      addObjects: [{ contour: ellipseContour(300, 300, 20, 12) }],
      adjusted: [],
      changeNote: 'cleanup',
    });
    expect(v2.version).toBe(2);
    expect(v2.parentRunId).toBe(run.id);
    expect(v2.kind).toBe('corrected');
    expect(v2.objectCount).toBe(2);
    expect(v2.changeNote).toBe('cleanup');

    const added = (await api.getMeasurements(v2.id)).find((m) => m.source === 'added')!;
    expect(added.area).toBeGreaterThan(700);
    expect(added.circularity).toBeLessThan(1);

    expect(JSON.stringify(await api.getMeasurements(run.id))).toBe(before);
    expect((await api.listRuns(exp.id)).map((r) => r.version)).toEqual([1, 2]);
  });

  it('csv export contains every stored object', async () => {
    const { run } = await seedRun();
    const csv = await (await api.exportCsv(run.id)).text();
    expect(csv.split('\n').filter((l) => !l.startsWith('#'))).toHaveLength(4);
  });
});

describe('review workflow', () => {
  it('reviewer comments, suggests and decides; researcher resolves suggestions', async () => {
    const { run } = await seedRun();
    const a = await api.sendForReview({ runId: run.id, reviewerEmail: DEMO_REVIEWER.email });

    await as(DEMO_REVIEWER);
    const ann = await api.addAnnotation(a.id, { objectId: 2, suggestion: 'Looks like debris' });
    await api.addComment(a.id, 'Please check object 2');
    const decided = await api.decide(a.id, { decision: 'changes_requested', comment: 'See suggestion' });
    expect(decided.status).toBe('changes_requested');
    await expect(api.resolveAnnotation(ann.id, 'accepted')).rejects.toMatchObject({ status: 403 });

    await as(DEMO_RESEARCHER);
    await expect(api.decide(a.id, { decision: 'approved' })).rejects.toMatchObject({ status: 403 });
    expect((await api.resolveAnnotation(ann.id, 'accepted')).status).toBe('accepted');
    const full = await api.getReview(a.id);
    expect(full.comments.length).toBe(2);
    expect(full.annotations[0].status).toBe('accepted');
  });
});

describe('assistant', () => {
  it('answers in Bangla and surfaces simulated failures', async () => {
    const { run } = await seedRun();
    const bn = await api.explain({ analysisId: run.id, question: 'circularity কী?', language: 'bn' });
    expect(bn.answer).toContain('বৃত্তাকারতা');
    localStorage.setItem('cs_sim_assistant', 'quota');
    await expect(api.explain({ analysisId: run.id, question: 'hi', language: 'en' })).rejects.toMatchObject({ status: 429 });
  });
});
