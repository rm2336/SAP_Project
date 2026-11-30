// https://reactrouter.com/start/declarative/installation
// https://react.dev/reference/react-dom/components/form
// https://react.dev/reference/react/useEffect

import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import Navbar from './navbar.tsx'
import './App.css'

function Register() {
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        email: '',
        role: 'user'
    });

    const handleInput = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await fetch('http://127.0.0.1:8000/accounts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }
        } catch (error) {
            console.log(error.message);
        }
    }

    return (
        <div>
            <h1>Create new account</h1>
             <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    name="username"
                    placeholder="Username"
                    value={formData.username}
                    onChange={handleInput}
                    required
                />
                <input
                    type="text"
                    name="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleInput}
                    required
                />
                <input
                    type="text"
                    name="email"
                    placeholder="E-Mail Address"
                    value={formData.email}
                    onChange={handleInput}
                    required
                />
                <input
                    type="text"
                    name="role"
                    placeholder="Role"
                    value={formData.role}
                    onChange={handleInput}
                    required
                />
                <button type="submit">Register</button>
             </form>
        </div>
    );
}

function Home() {
    return (
      <section id="center">
        <div>
          <h1>Best Blog</h1>
          <p>Welcome to best blog!</p>
        </div>
      </section>
    )
}

function Login() {
    const [formData, setFormData] = useState({
        username: '',
        password: '',
    });

    const handleInput = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        console.log('Submitting ' + JSON.stringify(formData))
        const payloadData = new URLSearchParams()
        payloadData.append('username', formData.username)
        payloadData.append('password', formData.password)
        try {
            const response = await fetch('http://127.0.0.1:8000/accounts-vulnerable', {
                method: 'POST',
                body: payloadData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }
            console.log("Injecting SQL...")
            console.log(data)
        } catch (error) {
            console.log(error.message);
        }
    }

    return (
        <div>
            <h1>Log into your account</h1>
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    name="username"
                    placeholder="Username"
                    value={formData.username}
                    onChange={handleInput}
                />
                <input
                    type="text"
                    name="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleInput}
                 />
                 <button type="submit">Log in</button>
            </form>
        </div>
    )
}

function App() {
  const navbarLinks = [
      { text: 'Home', url: '/'},
      { text: 'Register', url: '/register'},
      { text: 'Login', url: '/login'}
  ];
  const [data, setData] = useState({
      username: '',
      password: '',
      email: '',
      role: '',
  });

  useEffect(() => {
      const cleanup = new AbortController()
    async function fetchOldestAccount() {
      try {
        const response = await fetch('http://127.0.0.1:8000/accounts/1', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        const json = await response.json()
        console.log(json)
        console.log(data)

        if (!response.ok) {
            throw new Error(data.message);
        }

        setData(json)
        } catch (error) {
                console.log(error.message);
        }
    }
    fetchOldestAccount()
    return () => cleanup.abort()
}, [])


  return (
    <>
      <section id="top">
        <div>
            <Navbar links={navbarLinks} />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
            </Routes>
            <p>Hall of Fame Account: {data.username}, {data.email}, Password: {data.password}</p>
        </div>
      </section>
    </>
  )
}

export default App
