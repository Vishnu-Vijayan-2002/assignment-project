import { BookOpenCheck, Plus } from 'lucide-react';

export default function Navbar({ onNewPublication }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <BookOpenCheck size={22} />
          </div>
          <div>
            <div className="brand-title-row">
              <span className="brand-name">DocuMint</span>
              <span className="brand-pill">Docs Hub</span>
            </div>
            <p className="brand-subtitle">
              Technical Whitepaper &amp; API Documentation Registry
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onNewPublication}
        >
          <Plus size={18} />
          <span>New Publication</span>
        </button>
      </div>
    </header>
  );
}

