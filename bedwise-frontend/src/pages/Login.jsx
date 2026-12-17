import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const schema = z.object({
  username: z.string().trim().min(1, 'Enter a username'),
  password: z.string().min(1, 'Enter a password'),
})

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  })

  async function onSubmit(values) {
    setServerError('')
    const result = await login(values.username, values.password)
    if (!result.ok) {
      setServerError(result.message)
      return
    }
    if (result.role === 'SUPER_ADMIN') {
      navigate('/super/overview', { replace: true })
    } else if (result.role === 'PUBLIC_USER') {
      navigate('/', { replace: true })
    } else {
      navigate('/admin/dashboard', { replace: true })
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div>
          <span className="eyebrow">Account access</span>
          <h1 id="login-title">Sign in</h1>
          <p>Use the account assigned to you.</p>
        </div>
        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <label>
            <span>Username</span>
            <input {...register('username')} autoComplete="username" disabled={isSubmitting} />
            {errors.username && <small className="field-error">{errors.username.message}</small>}
          </label>
          <label>
            <span>Password</span>
            <input type="password" {...register('password')} autoComplete="current-password" disabled={isSubmitting} />
            {errors.password && <small className="field-error">{errors.password.message}</small>}
          </label>
          <button className="primary-button full-width" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}
