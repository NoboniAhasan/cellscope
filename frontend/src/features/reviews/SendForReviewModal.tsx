import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { api } from '../../services/api';
import { DEMO_REVIEWER } from '../../services/mock/db';
import { errorMessage } from '../../services/errors';

export function SendForReviewModal({ open, onClose, runId, version }: { open: boolean; onClose: () => void; runId: number; version: number }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const send = useMutation({
    mutationFn: () => api.sendForReview({ runId, reviewerEmail: email }),
    onSuccess: (a) => {
      qc.invalidateQueries();
      toast.success(`Version ${version} sent to ${a.reviewerName ?? 'the reviewer'}`);
      setEmail('');
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const submit = () => {
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid reviewer email address.');
    send.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send for review"
      description={`Version ${version} will be shared read-only with the reviewer.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={send.isPending} icon={<Send className="h-4 w-4" />} onClick={submit}>Send</Button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-3">
        <Field label="Reviewer email" type="email" icon={<Mail className="h-4 w-4" />} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="reviewer@lab.edu" error={error} />
        <button type="button" onClick={() => setEmail(DEMO_REVIEWER.email)} className="text-xs text-cyan-300 hover:text-cyan-200">
          Use the demo reviewer ({DEMO_REVIEWER.email})
        </button>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
