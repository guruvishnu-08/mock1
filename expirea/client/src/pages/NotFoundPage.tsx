import { Link } from 'react-router-dom';
import { en } from '../locales/en';
import { EmptyState } from '../components/ui/EmptyState';

export default function NotFoundPage() {
  return (
    <EmptyState
      title={en.notFound.title}
      description={en.notFound.description}
      action={
        <Link to="/" className="btn btn-primary">
          {en.notFound.backHome}
        </Link>
      }
    />
  );
}
