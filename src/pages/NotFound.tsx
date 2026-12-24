import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center' }}>
      <h1>Page not found</h1>
      <p className="muted">That page does not exist. It may have moved.</p>
      <Link className="btn primary" to="/">Go home</Link>
    </div>
  );
}
