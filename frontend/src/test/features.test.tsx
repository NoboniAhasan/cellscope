import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';
import { AuthProvider } from '../hooks/useAuth';
import { Curtain } from '../components/ui/Curtain';
import { RoadmapView } from '../features/project/RoadmapView';
import { diffRuns } from '../features/comparison/VersionDiff';
import { initDb, resetDb } from '../services/mock/db';
import { runPipeline } from '../services/mock/pipeline';
import { renderView, STAGE_VIEWS } from '../services/mock/pipelineRender';
import { STAGES } from '../lib/pipelineInfo';
import { defaultParameters } from '../lib/presets';
import { ellipseContour, measureContour } from '../lib/geometry';
import { buildColorScale } from '../lib/colorBy';
import { assessObjects } from '../lib/confidence';
import type { GrayImage } from '../services/mock/imageStats';

function renderApp(path: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const T = { timeout: 6000 };

beforeEach(async () => {
  localStorage.clear();
  await initDb();
  await resetDb();
});

describe('pipeline stages & renderers', () => {
  const img: GrayImage = (() => {
    const w = 160, h = 120;
    const gray = new Uint8ClampedArray(w * h).fill(12);
    for (const [cx, cy] of [[50, 50], [78, 50], [120, 80]]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x - cx) ** 2 + (y - cy) ** 2 < 18 * 18) gray[y * w + x] = 230;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { rgba[i * 4] = gray[i]; rgba[i * 4 + 1] = gray[i]; rgba[i * 4 + 2] = gray[i]; rgba[i * 4 + 3] = 255; }
    return { gray, rgba, w, h, scale: 1, origW: w, origH: h };
  })();

  it('stage metadata lines up with the engine, in the slide order', () => {
    const r = runPipeline(img, defaultParameters('fluorescence'));
    expect(STAGES.map((s) => s.id)).toEqual(r.stages.map((s) => s.id));
    expect(STAGES.map((s) => s.num)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09']);
  });

  it('every stage view renders a full RGBA image without throwing', () => {
    const r = runPipeline(img, defaultParameters('fluorescence'));
    for (const s of STAGES) {
      for (const v of STAGE_VIEWS[s.id]) {
        const out = renderView(r, s.id, v.id);
        expect(out.width).toBe(r.w);
        expect(out.data.length).toBe(r.w * r.h * 4);
        expect(out.data[3]).toBe(255);
      }
    }
  });

  it('watershed view draws separation lines between the two touching discs', () => {
    const r = runPipeline(img, defaultParameters('fluorescence'));
    const v = renderView(r, 'watershed', 'regions');
    let white = 0;
    for (let i = 0; i < r.w * r.h; i++) if (v.data[i * 4] === 255 && v.data[i * 4 + 1] === 255 && v.data[i * 4 + 2] === 255) white++;
    expect(white).toBeGreaterThan(5);
    expect(r.regionCount).toBe(3);
  });
});

describe('analysis helpers', () => {
  it('diffs two versions into removed / added / unchanged', () => {
    const mk = (id: number, x: number, src: 'automated' | 'added' = 'automated') => measureContour(id, 1, ellipseContour(x, 50, 10, 10), src);
    const d = diffRuns([mk(1, 20), mk(2, 60), mk(3, 100)], [mk(1, 20), mk(3, 100), mk(4, 150, 'added')]);
    expect(d.removed.map((m) => m.id)).toEqual([2]);
    expect(d.added.map((m) => m.id)).toEqual([4]);
    expect(d.unchanged.map((m) => m.id)).toEqual([1, 3]);
  });

  it('colour scales produce a legend and a colour per object', () => {
    const ms = [10, 14, 18, 22, 26, 30, 34].map((r, i) => measureContour(i + 1, 1, ellipseContour(60 * (i + 1), 80, r, r), 'automated'));
    const q = assessObjects(ms, 600, 400);
    const area = buildColorScale('area', ms, q);
    expect(area.legend).toBeTruthy();
    expect(area.fn(ms[0])).toMatch(/^#[0-9a-f]{6}$/);
    expect(buildColorScale('default', ms, q).fn(ms[0])).toBeUndefined();
  });
});

describe('ui components', () => {
  it('curtain slider is keyboard accessible', async () => {
    render(<Curtain aspect={1.5} left={<i />} right={<i />} initial={50} />);
    const s = screen.getByRole('slider', { name: /reveal slider/i });
    expect(s).toHaveAttribute('aria-valuenow', '50');
    fireEvent.keyDown(s, { key: 'ArrowRight' });
    expect(s).toHaveAttribute('aria-valuenow', '53');
    fireEvent.keyDown(s, { key: 'ArrowLeft' });
    fireEvent.keyDown(s, { key: 'ArrowLeft' });
    expect(s).toHaveAttribute('aria-valuenow', '47');
  });

  it('roadmap shows a "You are here" marker inside the schedule and none outside it', () => {
    const { rerender } = render(<RoadmapView now={new Date(2026, 10, 26)} />);
    expect(screen.getByText(/you are here/i)).toBeInTheDocument();
    expect(screen.getByText(/now: phase 2/i)).toBeInTheDocument();
    rerender(<RoadmapView now={new Date(2026, 4, 3)} />);
    expect(screen.queryByText(/you are here/i)).not.toBeInTheDocument();
  });
});

describe('new pages', () => {
  it('Pipeline Lab is public and shows all nine steps', async () => {
    renderApp('/lab');
    expect(await screen.findByRole('heading', { name: /watch an image become/i }, T)).toBeInTheDocument();
    for (const s of STAGES) expect((await screen.findAllByText(s.short, {}, T)).length).toBeGreaterThan(0);
    expect(screen.getByText(/annotated image \+ measurement table/i)).toBeInTheDocument();
    expect(screen.getByText(/touching nuclei/i)).toBeInTheDocument();
  });

  it('Project hub tabs show the proposal content', async () => {
    renderApp('/project');
    expect(await screen.findByText(/what problem are we addressing/i, {}, T)).toBeInTheDocument();
    expect(screen.getAllByText(/segmentation errors/i).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('tab', { name: /team & references/i }));
    expect(await screen.findByText(/noboni ahasan/i)).toBeInTheDocument();
    expect(screen.getByText(/frontend & ui\/ux/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /architecture/i }));
    expect(await screen.findByText(/frontend ⇄ backend readiness/i)).toBeInTheDocument();
  });

  it('command palette opens with Ctrl+K and filters', async () => {
    localStorage.setItem('cs_token', 'mock-1');
    renderApp('/dashboard');
    await screen.findByText(/getting started/i, {}, T);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const dialog = await screen.findByRole('dialog', { name: /command palette/i });
    await userEvent.type(within(dialog).getByLabelText(/search commands/i), 'lab');
    expect(within(dialog).getByRole('option', { name: /pipeline lab/i })).toBeInTheDocument();
    expect(within(dialog).queryByRole('option', { name: /compare analyses/i })).not.toBeInTheDocument();
  });

  it('sidebar shows the researcher navigation (slide-4 concept)', async () => {
    localStorage.setItem('cs_token', 'mock-1');
    renderApp('/dashboard');
    await screen.findByText(/getting started/i, {}, T);
    for (const l of ['Dashboard', 'Experiments', 'Compare', 'Reports', 'Reviews', 'Pipeline Lab']) {
      expect(screen.getAllByRole('link', { name: new RegExp(l, 'i') }).length).toBeGreaterThan(0);
    }
  });

  it('reports page is reachable and empty state is friendly', async () => {
    localStorage.setItem('cs_token', 'mock-1');
    renderApp('/reports');
    expect(await screen.findByText(/no analyses to export yet/i, {}, T)).toBeInTheDocument();
  });
});
