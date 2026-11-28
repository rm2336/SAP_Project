// https://reactrouter.com/start/declarative/installation

import { useState } from 'react'
import { Routes, Route } from 'react-router'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import Navbar from './navbar.tsx'
import './App.css'

function Register() {
    return (
        <div>
            <h1>Create new account</h1>
        </div>
    )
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
    return (
        <div>
            <h1>Log into your account</h1>
            <p>Add a form...</p>
        </div>
    )
}

function App() {
  const [count, setCount] = useState(0)
  const navbarLinks = [
      { text: 'Home', url: '/'},
      { text: 'Register', url: '/register'},
      { text: 'Login', url: '/login'}
  ];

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
        </div>
      </section>
    </>
  )
}

export default App
