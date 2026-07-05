'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ApiRequestError, useRequireAuth } from '@/lib/auth-context';
import {
  addEncounterDiagnosis,
  addEncounterNote,
  addEncounterVitals,
  fetchEncounter,
  signEncounter,
  type EncounterDetail,
} from '@/lib/encounters-api';

export default function EncounterDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { accessToken, isLoading } = useRequireAuth();
  const [encounter, setEncounter] = useState<EncounterDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [diagDesc, setDiagDesc] = useState('');
  const [vitals, setVitals] = useState({ bpSystolic: '', bpDiastolic: '', pulse: '', temperature: '' });
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    const data = await fetchEncounter(accessToken, id);
    setEncounter(data);
  }, [accessToken, id]);

  useEffect(() => {
    if (!isLoading && accessToken) {
      void load().catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load'));
    }
  }, [isLoading, accessToken, load]);

  async function runAction(action: 'note' | 'diagnosis' | 'vitals' | 'sign') {
    if (!accessToken) return;
    setActionLoading(true);
    setError(null);
    try {
      if (action === 'note') {
        await addEncounterNote(accessToken, id, { content: noteContent, type: 'GENERAL', isPrivate: false });
        setNoteContent('');
      } else if (action === 'diagnosis') {
        await addEncounterDiagnosis(accessToken, id, { description: diagDesc, type: 'PRIMARY' });
        setDiagDesc('');
      } else if (action === 'vitals') {
        await addEncounterVitals(accessToken, id, {
          bpSystolic: vitals.bpSystolic ? Number(vitals.bpSystolic) : null,
          bpDiastolic: vitals.bpDiastolic ? Number(vitals.bpDiastolic) : null,
          pulse: vitals.pulse ? Number(vitals.pulse) : null,
          temperature: vitals.temperature ? Number(vitals.temperature) : null,
        });
        setVitals({ bpSystolic: '', bpDiastolic: '', pulse: '', temperature: '' });
      } else {
        await signEncounter(accessToken, id);
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Action failed');
    } finally {
      setActionLoading(false);
    }
  }

  const locked = encounter?.status === 'SIGNED';

  if (isLoading || !accessToken) return <div className="flex min-h-screen items-center justify-center">Loading…</div>;

  return (
    <DashboardShell
      title={encounter ? `Encounter — ${encounter.patient?.name ?? ''}` : 'Encounter'}
      action={<Link href="/encounters" className="text-sm text-[var(--primary)] hover:underline">← Back</Link>}
    >
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {encounter && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[var(--border)] p-6">
            <h2 className="font-semibold">Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd>{encounter.status}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Type</dt><dd>{encounter.type}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Doctor</dt><dd>{encounter.doctor?.name}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Department</dt><dd>{encounter.department?.name}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Chief complaint</dt><dd>{encounter.chiefComplaint ?? '—'}</dd></div>
            </dl>
            {!locked && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void runAction('sign')}
                className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                Sign & lock
              </button>
            )}
          </section>

          <section className="space-y-4">
            {!locked && (
              <>
                <div className="rounded-xl border border-[var(--border)] p-4">
                  <h3 className="text-sm font-semibold">Clinical note</h3>
                  <textarea value={noteContent} onChange={(e) => setNoteContent(e.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
                  <button type="button" disabled={actionLoading || !noteContent} onClick={() => void runAction('note')} className="mt-2 rounded-lg border px-3 py-1.5 text-sm">Add note</button>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-4">
                  <h3 className="text-sm font-semibold">Diagnosis</h3>
                  <input value={diagDesc} onChange={(e) => setDiagDesc(e.target.value)} placeholder="Description" className="mt-2 w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm" />
                  <button type="button" disabled={actionLoading || !diagDesc} onClick={() => void runAction('diagnosis')} className="mt-2 rounded-lg border px-3 py-1.5 text-sm">Add diagnosis</button>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-4">
                  <h3 className="text-sm font-semibold">Vitals</h3>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input placeholder="BP systolic" value={vitals.bpSystolic} onChange={(e) => setVitals((v) => ({ ...v, bpSystolic: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                    <input placeholder="BP diastolic" value={vitals.bpDiastolic} onChange={(e) => setVitals((v) => ({ ...v, bpDiastolic: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                    <input placeholder="Pulse" value={vitals.pulse} onChange={(e) => setVitals((v) => ({ ...v, pulse: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                    <input placeholder="Temp °C" value={vitals.temperature} onChange={(e) => setVitals((v) => ({ ...v, temperature: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
                  </div>
                  <button type="button" disabled={actionLoading} onClick={() => void runAction('vitals')} className="mt-2 rounded-lg border px-3 py-1.5 text-sm">Record vitals</button>
                </div>
              </>
            )}

            <div className="rounded-xl border border-[var(--border)] p-4">
              <h3 className="text-sm font-semibold">Notes ({encounter.notes.length})</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {encounter.notes.map((n) => (
                  <li key={n.id} className="rounded border p-2">
                    <p className="text-xs text-slate-500">{n.author.name} · {new Date(n.createdAt).toLocaleString()}</p>
                    <p className="mt-1">{n.content}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--border)] p-4">
              <h3 className="text-sm font-semibold">Diagnoses ({encounter.diagnoses.length})</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {encounter.diagnoses.map((d) => (
                  <li key={d.id}>{d.type}: {d.description}{d.code ? ` (${d.code})` : ''}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
