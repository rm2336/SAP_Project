import React from 'react'
import { useState, useEffect } from 'react'

type BlogPost = {
    id?: number
  title: string
  category: string
  account_id: number
  contents: string
}

const Blog = () => {
    const [blogs, setBlogs] = useState<BlogPost[]>([])
    const [formData, setFormData] = useState({
        title: '',
        category: '',
        account_id: 1,
        contents: ''
    })

    useEffect(() => {
        async function loadBlogs() {
            try {
                const response = await fetch('http://127.0.0.1:8000/blogs')
                const json = await response.json()
                if (!response.ok) {
                    throw new Error(json.message)
                }
                setBlogs(json)
            } catch (error) {
                console.log(error.message)
            }
        }
    loadBlogs()
    }, [])

    const handleInput = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        })
    }

    const handleSubmit = async(e) => {
        e.preventDefault()
        try {
            const response = await fetch('http://127.0.0.1:8000/blogs', {
                method: 'POST',
                headers: {'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            })
            const data = await response.json()
            if (!response.ok) {
                throw new Error(data.message)
            }
            setBlogs((current) => [...current, data])
        } catch (error) {
            console.log(error.message)
        }
    }

    return (
        <div>
            <h1>Blog Editor</h1>
            <ul>
                {blogs.map((blog) => (
                    <li
                        key={blog.id}
                        dangerouslySetInnerHTML={{
                        __html: `${blog.title} (${blog.category}) : ${blog.contents}`
                     }}
                    />
                ))}
            </ul>
            <form onSubmit={handleSubmit}>
                <input name="title" value={formData.title} onChange={handleInput} placeholder="Title" required />
                <input name="category" value={formData.category} onChange={handleInput} placeholder="Category" required />
                <input name="contents" value={formData.contents} onChange={handleInput} placeholder="Contents" required />
                <button type="submit">Create Post</button>
            </form>
        </div>
    )
};

export default Blog