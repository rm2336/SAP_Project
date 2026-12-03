import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'

type BlogPost = {
    id?: number
  title: string
  category: string
  account_id: number
  contents: string
}

const BlogViewer = () => {
    const [blogs, setBlogs] = useState<BlogPost[]>([])
    const [filter, setFilter] = useState('')
    const [filterText, setFilterText] = useState('')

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
    }, [])

    const handleFilterInput = (e: ChangeEvent<HTMLInputElement>) => {
        setFilterText(e.target.value)

        if (e.target.value.trim() === '') {
            setFilter('')
        }
    }

    const handleFilterSubmit = async(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setFilter(filterText)
        console.log("Applying filter " + filter)
    }

    // Filter results
    const filteredBlogs = filter ? blogs.filter((blog) => blog.category === filter)
                                 : blogs
    // Filter according to search
    const [searchParams] = useSearchParams()
    const q = searchParams.get('search') || ''
    console.log("Blog viewer is using search parameters: " + q)
    const searchResults = q ? filteredBlogs.filter((blog) => blog.contents.toLowerCase().includes(q.toLowerCase()))
                            : filteredBlogs

    return (
        <div>
            <h1>Latest Entries</h1>
            <ul>
                {searchResults.map((blog) => (
                    <li
                        key={blog.id}
                    >${blog.title} (${blog.category}) : ${blog.contents}</li>
                ))}
            </ul>
            <form onSubmit={handleFilterSubmit}>
                <input name="filter" value={filterText} onChange={handleFilterInput} placeholder="Filter inputs" />
                <button type="submit">Filter Posts</button>
            </form>
        </div>
    )
};

export default BlogViewer