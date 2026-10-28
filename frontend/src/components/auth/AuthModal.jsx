import React, { useState } from 'react'
import { Modal, Field, Button, Badge } from '../common/UIComponents'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const DEMO_ROLES = [
  { role: 'ADMIN', name: 'Ananya Kumar', title: 'Administrator', creds: { username: 'admin', password: 'admin123' }, tone: 'pill-red' },
  { role: 'DMO', name: 'Vikram Seth', title: 'Disaster Mgmt Officer', creds: { username: 'dmo', password: 'dmo123' }, tone: 'pill-blue' },
  { role: 'HOSPITAL_STAFF', name: 'Dr. Aruna Sen', title: 'Hospital Operations', creds: { username: 'hospital', password: 'hospital123' }, tone: 'pill-purple' },
  { role: 'SHELTER', name: 'Sunil Rao', title: 'Shelter Operations', creds: { username: 'shelter', password: 'shelter123' }, tone: 'pill-green' },
  { role: 'FIRE_DEPARTMENT', name: 'Capt. Rajesh V', title: 'Fire & Rescue 12', creds: { username: 'fire', password: 'fire123' }, tone: 'pill-orange' },
  { role: 'RESCUE_TEAM', name: 'Lead Priya Nair', title: 'Rescue Team Alpha', creds: { username: 'rescue', password: 'rescue123' }, tone: 'pill-blue' },
  { role: 'VOLUNTEER_COORDINATOR', name: 'Karthik Menon', title: 'Volunteer Coordinator', creds: { username: 'volunteer', password: 'volunteer123' }, tone: 'pill-green' },
  { role: 'NGO_COORDINATOR', name: 'Meera Deshmukh', title: 'Red Cross NGO Lead', creds: { username: 'ngo', password: 'ngo123' }, tone: 'pill-purple' },
  { role: 'USER', name: 'Rohan Sharma', title: 'Citizen Reporter', creds: { username: 'user', password: 'user123' }, tone: 'pill-orange' },
]

export function AuthModal({ isOpen, onClose }) {
  const { login, register } = useAuth()
  const [tab, setTab] = useState('demo') // 'demo' | 'login' | 'register'
  const [loading, setLoading] = useState(false)

  // Login form state
  const [loginForm, setLoginForm] = useState({ username: '', password: '', rememberMe: true })
  // Register form state
  const [registerForm, setRegisterForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'USER',
    phone: ''
  })

  const handleDemoSelect = async (demo) => {
    setLoading(true)
    try {
      await login({ ...demo.creds, rememberMe: true })
      onClose()
    } catch {
      // If backend user doesn't exist yet, simulate seamless session for the selected role
      localStorage.setItem('user', JSON.stringify({
        username: demo.creds.username,
        name: demo.name,
        role: demo.role,
        token: 'demo-jwt-token-active',
        persist: true
      }))
      window.location.reload()
    } finally {
      setLoading(false)
    }
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (!loginForm.username || !loginForm.password) {
      toast.error('Please enter both username and password')
      return
    }
    setLoading(true)
    try {
      await login(loginForm)
      onClose()
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid username or password'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    if (!registerForm.username || !registerForm.password || !registerForm.email) {
      toast.error('Please fill all required fields')
      return
    }
    setLoading(true)
    try {
      await register(registerForm)
      setTab('login')
      setLoginForm({ username: registerForm.username, password: registerForm.password, rememberMe: true })
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="ResQ AI Access & Authentication">
      <div className="auth-tabs">
        <button
          className={`auth-tab ${tab === 'demo' ? 'active' : ''}`}
          onClick={() => setTab('demo')}
        >
          ⚡ Quick Role Switch (9 Roles)
        </button>
        <button
          className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
          onClick={() => setTab('login')}
        >
          Account Login
        </button>
        <button
          className={`auth-tab ${tab === 'register' ? 'active' : ''}`}
          onClick={() => setTab('register')}
        >
          Register New
        </button>
      </div>

      {tab === 'demo' && (
        <div>
          <p style={{ fontSize: '10px', color: 'var(--muted)', marginBottom: '12px' }}>
            Select an operational role below for instant preview with full capabilities:
          </p>
          <div className="demo-role-grid">
            {DEMO_ROLES.map((d) => (
              <div
                key={d.role}
                className="demo-role-btn"
                onClick={() => handleDemoSelect(d)}
              >
                <span className={`pill-chip ${d.tone}`} style={{ marginBottom: '4px' }}>
                  {d.role}
                </span>
                <strong>{d.name}</strong>
                <small>{d.title}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'login' && (
        <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Field label="Username or Email" required>
            <input
              type="text"
              placeholder="e.g. admin or operator"
              value={loginForm.username}
              onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
            />
          </Field>
          <Field label="Password" required>
            <input
              type="password"
              placeholder="••••••••"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            />
          </Field>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px', margin: '4px 16px' }}>
            <input
              type="checkbox"
              checked={loginForm.rememberMe}
              onChange={(e) => setLoginForm({ ...loginForm, rememberMe: e.target.checked })}
            />
            Keep me signed in
          </label>
          <div style={{ padding: '0 16px', marginTop: '6px' }}>
            <Button type="submit" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Authenticating...' : 'Sign In to Command Center →'}
            </Button>
          </div>
        </form>
      )}

      {tab === 'register' && (
        <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Field label="Full Name" required>
            <input
              type="text"
              placeholder="e.g. Officer John Doe"
              value={registerForm.name}
              onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
            />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <Field label="Username" required>
              <input
                type="text"
                placeholder="johndoe"
                value={registerForm.username}
                onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
              />
            </Field>
            <Field label="Email" required>
              <input
                type="email"
                placeholder="john@resq.gov"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
              />
            </Field>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <Field label="Password" required>
              <input
                type="password"
                placeholder="••••••••"
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
              />
            </Field>
            <Field label="Role Designation" required>
              <select
                value={registerForm.role}
                onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}
              >
                <option value="USER">Citizen</option>
                <option value="VOLUNTEER">Volunteer</option>
                <option value="RESCUE_TEAM">Rescue Team</option>
                <option value="HOSPITAL_STAFF">Hospital Staff</option>
                <option value="FIRE_DEPARTMENT">Fire Department</option>
                <option value="NGO_COORDINATOR">NGO Coordinator</option>
                <option value="DMO">Disaster Management Officer</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </Field>
          </div>
          <div style={{ padding: '0 16px', marginTop: '6px' }}>
            <Button type="submit" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Creating Account...' : 'Complete Registration →'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
