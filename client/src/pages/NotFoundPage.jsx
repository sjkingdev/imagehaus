import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="empty">
      <h1 className="empty__title">Page not found</h1>
      <p className="empty__text">That address doesn’t lead anywhere in your gallery.</p>
      <Link className="button" to="/">Back to folders</Link>
    </div>
  );
}
