#https://fastapi.tiangolo.com/tutorial/first-steps/
#https://sqlmodel.tiangolo.com/tutorial/create-db-and-table/
#https://sqlmodel.tiangolo.com/tutorial/connect/create-connected-tables/#create-the-team-table
#https://sqlmodel.tiangolo.com/advanced/datetime/
#https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
#https://starlette.dev/middleware/
#https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
#https://argon2-cffi.readthedocs.io/en/stable/parameters.html

from fastapi import FastAPI, Depends, HTTPException, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlmodel import Field, SQLModel, create_engine, Session, select
from starlette.middleware.base import BaseHTTPMiddleware
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

class HardenedHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] ="nosniff"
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

engine = create_engine(sqlite_url, echo=False)

SQLModel.metadata.create_all(engine)

# initiates a database session
def get_session():
    with Session(engine) as session:
        yield session

ph = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)

def verifyPassword(hash: str, pw: str):
    try:
        return ph.verify(hash, pw)
    except VerifyMismatchError:
        return "False"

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
    statement = select(Account).where(Account.id == account_id)
    account = session.exec(statement).first()
    return {"username": account.username}
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found.")

@app.get("/accounts")
async def get_accounts(session: Session = Depends(get_session)):
    query = text(f'SELECT id, username, email, suspended, role FROM account')
    rows = session.exec(query)
    success = bool(rows)
    if success:
        return [dict(row._mapping) for row in rows]

@app.get("/blogs")
async def get_blogs():
    return blogs

@app.post("/accounts")
async def register_account(data: Account, session: Session = Depends(get_session)):
    hashedPw = ph.hash(data.password)
    newAccount = Account(
        username = data.username,
        password = hashedPw,
        email = data.email,
        role = data.role
    )
    session.add(newAccount)
    session.commit()
    session.refresh(newAccount)
    return {"message": "Registration successful."}

@app.post("/blogs")
async def post_blog(blog: Blog):
    next_id = max((blog["id"] for blog in blogs), default=0) + 1
    new_blog = {
        "id": next_id,
        "title": blog.title,
        "category": blog.category,
        "contents": blog.contents
    }
    blogs.append(new_blog)
    return {"blog_quantity": len(blogs), "data": new_blog}

@app.post("/login")
async def login(username: str = Form(...), password: str = Form(...), session: Session = Depends(get_session)):
    user = session.query(Account).filter(Account.username == username).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    try:
        ph.verify(user.password, password)
    except VerifyMismatchError:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if (user.suspended == True):
        return {"authenticated": False, "message": "Account is suspended."}
    else:
        return {
            "authenticated": True,
            "user": {"username": user.username, "role": user.role}
        }

@app.put("/accounts/{account_id}")
async def get_account(account_id: int, session: Session = Depends(get_session)):
    statement = select(Account).where(Account.id == account_id)
    account = session.exec(statement).first()
    if account.suspended == True:
        account.suspended = False
    else:
        account.suspended = True
    session.add(account)
    session.commit()
    session.refresh(account)
    return {"id": account.id, "username": account.username}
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
    for index, blog in enumerate(blogs):
        if blog["id"] == blog_id:
            blogs.pop(index)
    if blog is None:
        raise HTTPException(status_code=404, detail="Blog not found.")
    return {"message": "Blog deleted."}



