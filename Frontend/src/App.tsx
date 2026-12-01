// https://reactrouter.com/start/declarative/installation
// https://react.dev/reference/react-dom/components/form
// https://react.dev/reference/react/useEffect

import { useState, useEffect } from 'react'
import { Routes, Route, useSearchParams, useNavigate } from 'react-router'
//import { useSearchParams } from 'react-router-dom'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import Navbar from './navbar.tsx'
import Blog from './blog.tsx'
import BlogViewer from './blogviewer.tsx'
import AdminView from './adminview.tsx'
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

function SearchBlogs() {
    const [searchParams, setSearchParams] = useSearchParams()
    const [blogViewer, setBlogViewer] = useState<BlogViewer>()
    const q = searchParams.get('search') || ''
    if (q == '') {
        return (
            <>
            <div>
                <form>
                    <input type="text" name="search" placeholder="Search blogs"
                    />
                    <button onSubmit={SearchBlogs}>Search</button>
                </form>
            </div>
        <div dangerouslySetInnerHTML={{__html: q}}>
        </div>
        </>
        )
    }
    else {
        return (
            <>
            <div>
                <form>
                    <input type="text" name="search" placeholder="Search blogs"
                    />
                    <button onSubmit={SearchBlogs}>Search</button>
                </form>
                <p>Search results for:</p>
            </div>
            <div dangerouslySetInnerHTML={{__html: q}}>
            </div>
        </>
      )
  }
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

function Login( {isAuthenticated, setIsAuthenticated, isAdmin, setIsAdmin} ) {
    const navigate = useNavigate()
    const [formData, setFormData] = useState({
        username: '',
        password: '',
    });
    const [loginMessage, setLoginMessage] = useState('')

    useEffect(() => {
        const token = sessionStorage.getItem('isAuthenticated')
        if (token) {
            navigate('/', {replace: true})
        }
    }, [navigate])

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
            //const response = await fetch('http://127.0.0.1:8000/accounts-vulnerable', {
            const response = await fetch('http://127.0.0.1:8000/login', {
                method: 'POST',
                body: payloadData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }
            console.log(data)

            if (data.authenticated) {
                setIsAuthenticated(true)
                sessionStorage.setItem('isAuthenticated', 'true')
                setLoginMessage('Login successful!')
            }
            else {
                setLoginMessage(data.message)
            }
        console.log(data.user.role)
            if (data.user.role == 'admin') {
                setIsAdmin(true)
                sessionStorage.setItem('isAdmin', 'true')
            }
            navigate('/', {replace: true})
        } catch (error) {
            console.log(error.message);
        }
    }

    return (
        <div>
            <h1>Log into your account</h1>
            <h1 style={{color:'red'}}>{loginMessage}</h1>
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

function Logout( {isAuthenticated, setIsAuthenticated, isAdmin, setIsAdmin} ) {
    const navigate = useNavigate()

    useEffect(() => {
        setIsAuthenticated(false)
        setIsAdmin(false)
        sessionStorage.clear()
        console.log("Authenticated: " + isAuthenticated)
        console.log("Admin privileges: " + isAdmin)
        navigate('/', {replace: true})
    }, [navigate])

    return null
}

function App() {
    const [queryParam, setQueryParam] = useState('')
    const [isAuthenticated, setIsAuthenticated] = useState(
        () => sessionStorage.getItem('isAuthenticated') === 'true'
    )
    const [isAdmin, setIsAdmin] = useState(
        () => sessionStorage.getItem('isAdmin') === 'true'
    )
  const navbarLinksOffline = [
      { label: 'Home', to: '/'},
      { label: 'Register', to: '/register'},
      { label: 'Login', to: '/login'},
  ];
  const navbarLinksOnline = [
      { label: 'Home', to: '/'},
      { label: 'Blog', to: '/blog'},
      { label: 'Preferences', to: '/preferences'},
      { label: 'Logout', to: '/logout'}
  ];
    const navbarLinksAdmin = [
      { label: 'Home', to: '/'},
      { label: 'Blog', to: '/blog'},
      { label: 'Preferences', to: '/preferences'},
      { label: 'Admin Settings', to:'/admin'},
      { label: 'Logout', to: '/logout'}
  ];
  const [data, setData] = useState({
      username: '',
      password: '',
      email: '',
      role: '',
  });

  useEffect(() => {
      console.log("Admin privileges: " + isAdmin)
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

  const token = sessionStorage.getItem("isAuthenticated")
  const second_token = sessionStorage.getItem("isAdmin")
  console.log(token)
  console.log(second_token)

  if (!token)  {
      return (
        <>
          <section id="top">
            <div>
                <Navbar links={navbarLinksOffline} />
                <Routes>
                    <Route path="/" element=<> {<Home />} {<SearchBlogs />} </> />
                    <Route path="/register" element={<Register />} />
                    <Route path="/login" element={<Login isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated}
                                                    isAdmin={isAdmin} setIsAdmin={setIsAdmin}/>} />
                </Routes>
                <p>Hall of Fame Account: {data.username}, {data.email}, Password: {data.password}</p>
                <BlogViewer/>
            </div>
          </section>
        </>
      )
  }
  else if (second_token) {
    return (
         <>
          <section id="top">
            <div>
                <Navbar links={navbarLinksAdmin} />
                <Routes>
                    <Route path="/" element=<> {<Home />} {<SearchBlogs />} </> />
                    <Route path="/logout" element={<Logout isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated}
                                                    isAdmin={isAdmin} setIsAdmin={setIsAdmin}/>} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/admin" element={<AdminView />} />
                </Routes>
                <p>Hall of Fame Account: {data.username}, {data.email}, Password: {data.password}</p>
                <BlogViewer/>
            </div>
          </section>
        </>
    )
  }
  else
    return (
         <>
          <section id="top">
            <div>
                <Navbar links={navbarLinksOnline} />
                <Routes>
                    <Route path="/" element=<> {<Home />} {<SearchBlogs />} </> />
                    <Route path="/logout" element={<Logout isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated}
                                                    isAdmin={isAdmin} setIsAdmin={setIsAdmin}/>} />
                    <Route path="/blog" element={<Blog />} />
                </Routes>
                <p>Hall of Fame Account: {data.username}, {data.email}, Password: {data.password}</p>
                <BlogViewer/>
            </div>
          </section>
        </>
    )
}

export default App
