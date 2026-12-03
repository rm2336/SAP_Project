import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react'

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
        contents: ''
    })
    const [filter, setFilter] = useState('')
    const [filterText, setFilterText] = useState('')
    const [selectedCategory, setSelectedCategory] = useState(
    decodeURIComponent(window.location.hash.substring(1))
    )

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
                console.log(error instanceof Error ? error.message : error)
            }
        }
    loadBlogs()

    const handleHashChange = () => {
      setSelectedCategory(decodeURIComponent(window.location.hash.substring(1)))
        }
        window.addEventListener('hashchange', handleHashChange)
        return () => window.removeEventListener('hashchange', handleHashChange)
        }, [])

    const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        })
    }

    const handleFilterInput = (e: ChangeEvent<HTMLInputElement>) => {
        setFilterText(e.target.value)

        if (e.target.value.trim() === '') {
            setFilter('')
        }
    }

    const handleSubmit = async(e: FormEvent<HTMLFormElement>) => {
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
            setBlogs((current) => [...current, data.data])
        } catch (error) {
            console.log(error instanceof Error ? error.message : error)
        }
    }

    const handleFilterSubmit = async(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setFilter(filterText)
        console.log("Applying filter " + filter)
    }

    async function updateBlog(blogId: number | undefined, blogTitle: string, blogCategory: string, blogContents: string) {
        try {
            const response = await fetch(`http://127.0.0.1:8000/blogs/${blogId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title: blogTitle,
                    category: blogCategory,
                    contents: blogContents
                })
            });

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message)
           }
            setBlogs((prevBlogs) =>
            prevBlogs.map((blog) =>
              blog.id === blogId
                  ? { ...blog, title: blogTitle, category: blogCategory, contents: blogContents }
                  : blog
              )
            )
           } catch (error) {
               console.log(error instanceof Error ? error.message : error)
        }
    }

    async function deleteBlog(blogId: number | undefined) {
        try {
            const response = await fetch(`http://127.0.0.1:8000/blogs/${blogId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            const json = await response.json()
            if (!response.ok) {
                throw new Error(json.message)
           }
           setBlogs((blogs) =>
                blogs.filter((blog) => blog.id !== blogId))
           } catch (error) {
               console.log(error instanceof Error ? error.message : error)
        }

    }
    // Filter results
    const filteredBlogs = filter ? blogs.filter((blog) => blog.category === filter)
                                 : blogs
    const filteredBlogsChained = selectedCategory ? filteredBlogs.filter((blog) => blog.category === selectedCategory)
                                 : filteredBlogs;

    return (
        <div>
            <h1>Blog Editor</h1>
            <h1>Showing blogs in category: <strong>${selectedCategory}</strong></h1>
            <ul>
                {filteredBlogsChained.map((blog) => (
                <li key={blog.id}>
                  <span>${blog.id} - ${blog.title} (${blog.category}) : ${blog.contents}</span>
                  <button onClick={() => deleteBlog(blog.id)}>Delete</button>{' '}
                  <button onClick={() => updateBlog(blog.id, formData.title, formData.category, formData.contents)}>Edit</button>
                 </li>
                ))}
            </ul>
            <form onSubmit={handleSubmit}>
                <input name="title" value={formData.title} onChange={handleInput} placeholder="Title" required />
                <input name="category" value={formData.category} onChange={handleInput} placeholder="Category" required />
                <input name="contents" value={formData.contents} onChange={handleInput} placeholder="Contents" required />
                <button type="submit">Create Post</button>
            </form>
            <form onSubmit={handleFilterSubmit}>
                <input name="filter" value={filterText} onChange={handleFilterInput} placeholder="Filter inputs" />
                <button type="submit">Filter Posts</button>
            </form>
        </div>
    )
};

export default Blog