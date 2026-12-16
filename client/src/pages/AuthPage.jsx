import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import Logo from '../components/Logo';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = useMutation({
    mutationFn: () => (isSignup ? api.signup(form) : api.login({ email: form.email, password: form.password })),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(['me'], user);
      navigate(location.state?.from || '/', { replace: true });
    },
  });

  return (
    <div className="auth">
      <div className="auth__panel">
        <div className="auth__brand">
          <Logo size={40} />
          <h1 className="auth__title">{isSignup ? 'Create your gallery' : 'Welcome back'}</h1>
          <p className="auth__lead">
            {isSignup ? 'Sign up to save images into folders and browse them as a gallery.' : 'Log in to open your folders.'}
          </p>
        </div>

        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            submit.mutate();
          }}
        >
          {isSignup && (
            <label className="form__field">
              <span className="form__label">Display name</span>
              <input className="form__input" value={form.displayName} onChange={set('displayName')} maxLength={50} autoComplete="nickname" required />
            </label>
          )}
          <label className="form__field">
            <span className="form__label">Email</span>
            <input className="form__input" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label className="form__field">
            <span className="form__label">Password</span>
            <input
              className="form__input"
              type="password"
              value={form.password}
              onChange={set('password')}
              minLength={isSignup ? 8 : undefined}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
            />
            {isSignup && <span className="form__hint">At least 8 characters.</span>}
          </label>
          {submit.error && <p className="form__error" role="alert">{submit.error.message}</p>}
          <button className="button button--block" disabled={submit.isPending}>
            {submit.isPending ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
          </button>
        </form>

        <p className="auth__switch">
          {isSignup ? 'Already have an account?' : 'New to Arcadia?'}{' '}
          <Link to={isSignup ? '/login' : '/signup'} state={location.state}>{isSignup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </div>
    </div>
  );
}
