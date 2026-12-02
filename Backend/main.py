#https://fastapi.tiangolo.com/tutorial/first-steps/
#https://sqlmodel.tiangolo.com/tutorial/create-db-and-table/
#https://sqlmodel.tiangolo.com/tutorial/connect/create-connected-tables/#create-the-team-table
#https://sqlmodel.tiangolo.com/advanced/datetime/
#https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
#https://starlette.dev/middleware/
from fastapi import FastAPI, Depends, HTTPException, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from sqlalchemy import text
from sqlmodel import Field, SQLModel, create_engine, Session, select
from datetime import datetime, UTC
from starlette.middleware.base import BaseHTTPMiddleware

class HardenedHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] ="no-sniff"
        return response

class Account(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str
    password: str
    email: str
    role: str
    suspended: bool | None = Field(default=False)

class Blog(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    account_id: int | None = Field(default=None, foreign_key="account.id")
    title: str
    category: str
    contents: str

class BlogUpdate(SQLModel):
    title: str
    category: str
    contents: str

class Login(SQLModel, table=False):
    username: str
    password: str

sqlite_file_name = "database.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"

engine = create_engine(sqlite_url, echo=True)

SQLModel.metadata.create_all(engine)

# initiates a database session
def get_session():
    with Session(engine) as session:
        yield session

app = FastAPI()

app.add_middleware(HardenedHeadersMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

blogs: list[dict] = []

@app.get("/")
async def root():
    return {"message": "This is a minimal example."}

@app.get("/accounts/{account_id}")
async def get_account(account_id: int, session: Session = Depends(get_session)):
    print(f"Received account id={account_id}")
    statement = select(Account).where(Account.id == account_id)
    account = session.exec(statement).first()
    print(f"Result={account}")
    return {"username": account.username, "email": account.email, "password": account.password, "role": account.role}
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found.")

@app.get("/accounts")
async def get_accounts(session: Session = Depends(get_session)):
    query = text(f'SELECT id, username, email, suspended, role FROM account')
    rows = session.exec(query)
    success = bool(rows)
    if success:
        return [dict(row._mapping) for row in rows]

@app.get("/xss/dom", response_class=HTMLResponse)
async def xss_dom_based(query: str = ""):
    return f'<html><body><p>Results for: {query}</p></body></html>'

@app.get("/blogs")
async def get_blogs():
    return blogs

@app.post("/accounts")
async def register_account(data: Account, session: Session = Depends(get_session)):
    session.add(data)
    session.commit()
    session.refresh(data)
    return {"message": "Registration successful."}

@app.post("/blogs")
async def post_blog(blog: Blog):
    next_id = max((blog["id"] for blog in blogs), default=0) + 1
    print(f"Next blog ID: {next_id}")
    new_blog = {
        "id": next_id,
        "title": blog.title,
        "category": blog.category,
        "contents": blog.contents
    }
    blogs.append(new_blog)
    return {"blog_quantity": len(blogs), "data": new_blog}

@app.post("/accounts-vulnerable")
async def sql_injection(username: str = Form(...), password: str = Form(...), session: Session = Depends(get_session)):
    query = text(f'SELECT * FROM account WHERE username = "{username}" AND password = "{password}"')
    rows = session.exec(query).fetchall()
    return [dict(row._mapping) for row in rows]

@app.post("/login")
async def login(username: str = Form(...), password: str = Form(...), session: Session = Depends(get_session)):
    #query = text(f'SELECT id, username, password, role, suspended FROM account WHERE username = :username AND password = :password LIMIT 1')
    query = text(f'SELECT * FROM account WHERE username = "{username}" AND password = "{password}"')
    #row = session.exec(query, params={"username": username, "password": password}).mappings().first()
    row = session.exec(query).mappings().first()
    success = bool(row)
    if not row:
        return {"authenticated": False, "message": "Invalid credentials."}
    if not success:
        return {"authenticated": False, "message": "Invalid credentials."}
    if (row["suspended"] == True):
        return {"authenticated": False, "message": "Account is suspended."}

    return {
        "authenticated": True,
        "user": {"id": row["id"], "username": row["username"], "role": row["role"]}
    }

@app.put("/accounts/{account_id}")
async def get_account(account_id: int, session: Session = Depends(get_session)):
    print(f"Received account id={account_id}")
    statement = select(Account).where(Account.id == account_id)
    account = session.exec(statement).first()
    print(f"Result={account}")
    if account.suspended == True:
        account.suspended = False
    else:
        account.suspended = True
    session.add(account)
    session.commit()
    session.refresh(account)
    return {"id": account.id, "username": account.username, "email": account.email, "password": account.password, "suspended": account.suspended}
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found.")

@app.put("/blogs/{blog_id}")
async def update_blog(blog_id: int, data: BlogUpdate):
    for index, blog in enumerate(blogs):
        if blog["id"] == blog_id:
            blog["title"] = data.title
            blog["category"] = data.category
            blog["contents"] = data.contents
    return {"id": blog_id, "title": data.title, "category": data.category, "contents": data.contents}
    if blog is None:
        raise HTTPException(status_code=404, detail="Blog not found.")


@app.delete("/blogs/{blog_id}", status_code=204)
async def delete_blog(blog_id: int):
    print(f"Received blog id={blog_id}")
    for index, blog in enumerate(blogs):
        if blog["id"] == blog_id:
            blogs.pop(index)
    if blog is None:
        raise HTTPException(status_code=404, detail="Blog not found.")
    return {"message": "Blog deleted."}



