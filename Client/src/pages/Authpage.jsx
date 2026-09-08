import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import LoginLeft from "../components/LoginLeft";
import { useAppContext } from "../context/AppContext";

const Authpage = ({ mode }) => {
  const { login, register } = useAppContext();
  const navigate = useNavigate();
  const isLogin = mode === "login";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <LoginLeft />
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <header className="auth-heading">
            <h1>{isLogin ? "Welcome back" : "Create an account"}</h1>
            <p>
              {isLogin
                ? "Sign in to continue building your next idea."
                : "Get started by entering your registration details."}
            </p>
          </header>
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}
          <form className="auth-form" onSubmit={handleSubmit}>
            {!isLogin && (
              <label>
                <span>Full name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  autoComplete="name"
                  required
                />
              </label>
            )}
            <label>
              <span>Email address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
            <label>
              <span>Password</span>
              <div className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  minLength="6"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>
            <button className="auth-submit" type="submit" disabled={loading}>
              {loading && <LoaderCircle className="spin" size={16} />}
              {isLogin ? "Sign in" : "Sign up"}
            </button>
          </form>
          <p className="auth-switch">
            {isLogin ? "New to Builder AI? " : "Already have an account? "}
            <Link to={isLogin ? "/register" : "/login"}>
              {isLogin ? "Create an account" : "Sign in here"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Authpage;
