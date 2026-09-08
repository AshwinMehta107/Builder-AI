const LoginLeft = () => (
  <aside className="auth-brand-panel">
    <div className="brand-lockup">
      <img src="/logo.svg" alt="Builder AI" className="brand-mark" />
      <span>Builder AI</span>
    </div>
    <div className="brand-copy">
      <div>
        <h2>Build your presence on web</h2>
        <p>
          Describe what you need, preview instantly, and customize your site in
          real-time. Reach the clean JSX, verified layouts, and instant code
          exports.
        </p>
      </div>
      <small>Copyright {new Date().getFullYear()} Builder AI</small>
    </div>
  </aside>
);

export default LoginLeft;
