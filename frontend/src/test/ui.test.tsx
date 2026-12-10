import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';
import { AuthProvider } from '../hooks/useAuth';
import { initDb, resetDb } from '../services/mock/db';
import { MeasurementsTable } from '../features/analysis/MeasurementsTable';
import { QualityWarnings } from '../features/analysis/QualityWarnings';
import { UploadZone, validateFile } from '../features/analysis/UploadZone';
import { ellipseContour, measureContour } from '../lib/geometry';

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
const submitButton = () => document.querySelector('button[type="submit"]') as HTMLButtonElement;

beforeEach(async () => {
  localStorage.clear();
  await initDb();
  await resetDb();
});

describe('routing & auth UI', () => {
  it('shows the landing page with the diagnosis notice', async () => {
    renderApp('/');
    expect(await screen.findByText(/measurable cells/i)).toBeInTheDocument();
    expect(screen.getByText(/Not for medical diagnosis/i)).toBeInTheDocument();
  });

  it('redirects logged-out visitors from a protected URL to login', async () => {
    renderApp('/dashboard');
    expect(await screen.findByRole('heading', { name: /sign in/i }, T)).toBeInTheDocument();
  });

  it('validates the login form', async () => {
    renderApp('/login');
    await screen.findByRole('heading', { name: /sign in/i });
    await userEvent.click(submitButton());
    expect(await screen.findByText(/enter your email/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
  });

  it('shows a clear error for a wrong password', async () => {
    renderApp('/login');
    await userEvent.type(await screen.findByLabelText(/email/i), 'demo.researcher@cellscope.dev');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrongpass');
    await userEvent.click(submitButton());
    expect(await screen.findByRole('alert', {}, T)).toHaveTextContent(/incorrect email or password/i);
  });

  it('validates the register form', async () => {
    renderApp('/register');
    await userEvent.click(await screen.findByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
  });

  it('researcher demo → dashboard; can create an experiment', async () => {
    renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name: /researcher demo/i }));
    expect(await screen.findByText(/getting started/i, {}, T)).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: /new experiment/i })[0]);
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /create experiment/i }));
    expect(await within(dialog).findByText(/give your experiment a title/i)).toBeInTheDocument();

    await userEvent.type(within(dialog).getByLabelText(/^title/i), 'My first experiment');
    await userEvent.click(within(dialog).getByRole('button', { name: /create experiment/i }));
    expect(await screen.findByRole('heading', { name: /my first experiment/i }, T)).toBeInTheDocument();
    expect(screen.getByText(/drop a microscopy image here/i)).toBeInTheDocument();
  });

  it('reviewer demo lands on reviews and is redirected away from the researcher dashboard', async () => {
    renderApp('/login');
    await userEvent.click(await screen.findByRole('button', { name: /reviewer demo/i }));
    expect(await screen.findByText(/nothing assigned yet/i, {}, T)).toBeInTheDocument();
  });

  it('reviewer opening /dashboard is sent to /reviews', async () => {
    localStorage.setItem('cs_token', 'mock-2');
    renderApp('/dashboard');
    expect(await screen.findByText(/nothing assigned yet/i, {}, T)).toBeInTheDocument();
  });
});

describe('analysis components', () => {
  const rows = [
    measureContour(1, 1, ellipseContour(50, 50, 10, 10), 'automated'),
    measureContour(2, 1, ellipseContour(150, 50, 30, 30), 'automated'),
    measureContour(3, 1, ellipseContour(250, 50, 20, 20), 'added'),
  ];

  it('renders measurements and reports selection', async () => {
    const picked: number[] = [];
    render(<MeasurementsTable rows={rows} selectedId={2} onSelect={(id) => picked.push(id)} />);
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(screen.getAllByRole('row')[2]).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getAllByRole('row')[3]);
    expect(picked).toEqual([3]);
  });

  it('sorts by area when the header is clicked', async () => {
    render(<MeasurementsTable rows={rows} selectedId={null} onSelect={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /area/i }));
    await userEvent.click(screen.getByRole('button', { name: /area/i })); // descending
    const first = screen.getAllByRole('row')[1];
    expect(first).toHaveTextContent('2'); // biggest object id 2
  });

  it('renders quality warnings with suggestions, or a positive empty state', () => {
    const { rerender } = render(
      <QualityWarnings warnings={[{ code: 'LOW_CONTRAST', severity: 'warning', message: 'Low contrast', suggestion: 'Use the preset' }]} />,
    );
    expect(screen.getByText('Low contrast')).toBeInTheDocument();
    expect(screen.getByText(/Use the preset/)).toBeInTheDocument();
    rerender(<QualityWarnings warnings={[]} />);
    expect(screen.getByText(/no quality warnings/i)).toBeInTheDocument();
  });

  it('validates uploads (type, size, empty)', () => {
    expect(validateFile({ type: 'application/pdf', size: 10 })).toMatch(/unsupported/i);
    expect(validateFile({ type: 'image/png', size: 21 * 1024 * 1024 })).toMatch(/20 MB/);
    expect(validateFile({ type: 'image/png', size: 0 })).toMatch(/empty/i);
    expect(validateFile({ type: 'image/jpeg', size: 1000 })).toBeNull();
  });

  it('shows an error and does not upload an invalid file', async () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <UploadZone experimentId={1} />
      </QueryClientProvider>,
    );
    const bad = new File(['x'], 'notes.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [bad] } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/unsupported file type/i));
  });
});
