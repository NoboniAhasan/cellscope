import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass className="h-8 w-8" />}
      title="Lost in the field of view"
      description="We couldn’t find the page you were looking for."
      action={<Link to="/"><Button variant="primary">Back to home</Button></Link>}
    />
  );
}
