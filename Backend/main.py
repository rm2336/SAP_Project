#https://fastapi.tiangolo.com/tutorial/first-steps/
#https://sqlmodel.tiangolo.com/tutorial/create-db-and-table/
#https://sqlmodel.tiangolo.com/tutorial/connect/create-connected-tables/#create-the-team-table
#https://sqlmodel.tiangolo.com/advanced/datetime/
#https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
#https://starlette.dev/middleware/
#https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
#https://argon2-cffi.readthedocs.io/en/stable/parameters.html
#https://docs.python.org/3/library/logging.html
#https://pypi.org/project/libinjection-python/

from fastapi import FastAPI, Depends, HTTPException, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlmodel import Field, SQLModel, create_engine, Session, select
from starlette.middleware.base import BaseHTTPMiddleware
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import logging, libinjection, hashlib

class HardenedHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self'; "
            "style-src 'self'; "
            "img-src 'self' data:; "
            "connect-src 'self' http://127.0.0.1:8000;"
            "base-uri 'self'; "
            "form-action 'self'; "
            "frame-ancestors 'none'"
        )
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

# initialise logging
audit = logging.getLogger("audit")
audit.setLevel(logging.INFO)
handler = logging.StreamHandler()
handler.setFormatter(logging.Formatter("%(asctime)s %(message)s"))
audit.addHandler(handler)
audit.propagate = False

ALLOWED = ("username", "account_id", "role", "status", "blog_id", "fingerprint")

def log_event(event: str, outcome: str, request: Request, **fields):
    record = {
        "event": event,
        "outcome": outcome,
        "route": request.url.path,
        "client": request.client.host if request.client else None,
    }
    for key in ALLOWED:
        if key in fields:
            record[key] = fields[key]
    audit.info("%s", record)

# initiates a database session
def get_session():
    with Session(engine) as session:
        yield session

# defines malicious input detection
def compute_fingerprint(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()[:12]
def detect_malicious_input(value: str, field: str, request: Request):
    sqli = libinjection.is_sql_injection(value)
    if sqli.get("is_sqli"):
        log_event("input_rejected", "sqli", request, field=field, fingerprint=sqli.get("fingerprint"), status=400)
        raise HTTPException(status_code=400, detail="Invalid input")
    if libinjection.is_xss(value).get("is_xss"):
        log_event("input_rejected", "xss", request, field=field, fingerprint=compute_fingerprint(value), status=400)
        raise HTTPException(status_code=400, detail="Invalid input")

# defines hashing
ph = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)

def verifyPassword(hash: str, pw: str):
    try:
        return ph.verify(hash, pw)
    except VerifyMismatchError:
        return "False"

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.add_middleware(HardenedHeadersMiddleware)

blogs: list[dict] = []

@app.get("/")
async def root():
    return {"message": "This is a minimal example."}

@app.get("/accounts/{account_id}")
async def get_account(account_id: int, request: Request, session: Session = Depends(get_session)):
    statement = select(Account).where(Account.id == account_id)
    account = session.exec(statement).first()
    if account is None:
        log_event("account_read", "failure", request, account_id=account_id, status=404)
        raise HTTPException(status_code=404, detail="Account not found.")
    log_event("account_read", "success", request, account_id=account_id, status=200)
    return {"username": account.username}

@app.get("/accounts")
async def get_accounts(request: Request, session: Session = Depends(get_session)):
    query = text(f'SELECT id, username, email, suspended, role FROM account')
    rows = session.exec(query)
    success = bool(rows)
    if success:
        log_event("account_list", "success", request, status=200)
        return [dict(row._mapping) for row in rows]

@app.get("/blogs")
async def get_blogs(request: Request):
    log_event("blog_list", "success", request, status=200)
    return blogs

@app.post("/accounts")
async def register_account(data: Account, request: Request, session: Session = Depends(get_session)):
    detect_malicious_input(data.username, "username", request)
    detect_malicious_input(data.email, "email", request)
    detect_malicious_input(data.role, "role", request)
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
    log_event("registration", "success", request, username=newAccount.username, account_id=newAccount.id, role=newAccount.role, status=200)
    return {"message": "Registration successful."}

@app.post("/blogs")
async def post_blog(blog: Blog, request: Request):
    detect_malicious_input(blog.title, "title", request)
    detect_malicious_input(blog.category, "category", request)
    detect_malicious_input(blog.contents, "contents", request)
    next_id = max((blog["id"] for blog in blogs), default=0) + 1
    new_blog = {
        "id": next_id,
        "title": blog.title,
        "category": blog.category,
        "contents": blog.contents
    }
    blogs.append(new_blog)
    log_event("blog_create", "success", request, blog_id=next_id, status=200)
    return {"blog_quantity": len(blogs), "data": new_blog}

@app.post("/login")
async def login(request: Request, username: str = Form(...), password: str = Form(...), session: Session = Depends(get_session)):
    detect_malicious_input(username, "username", request)
    user = session.query(Account).filter(Account.username == username).first()
    if not user:
        log_event("login", "failure", request, username=username, status=401)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    try:
        ph.verify(user.password, password)
    except VerifyMismatchError:
        log_event("login", "failure", request, username=username, status=401)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if (user.suspended == True):
        log_event("login", "failure", request, username=username, status=403)
        return {"authenticated": False, "message": "Account is suspended."}
    else:
        log_event("login", "success", request, username=username, status=200)
        return {
            "authenticated": True,
            "user": {"username": user.username, "role": user.role}
        }

@app.put("/accounts/{account_id}")
async def get_account(account_id: int, request: Request, session: Session = Depends(get_session)):
    statement = select(Account).where(Account.id == account_id)
    account = session.exec(statement).first()
    if account is None:
        log_event("account_suspension", "failure", request, account_id=account_id, status=404)
        raise HTTPException(status_code=404, detail="Account not found.")
    if account.suspended == True:
        account.suspended = False
    else:
        account.suspended = True
    session.add(account)
    session.commit()
    session.refresh(account)
    log_event("account_suspension", "success", request, account_id=account_id, status=200)
    return {"id": account.id, "username": account.username, "suspended": account.suspended}

@app.put("/blogs/{blog_id}")
async def update_blog(blog_id: int, request: Request, data: BlogUpdate):

    for index, blog in enumerate(blogs):
        if blog is None:
            log_event("blog_update", "failure", request, blog_id=blog_id, status=400)
            raise HTTPException(status_code=404, detail="Blog not found.")
        if blog["id"] == blog_id:
            blog["title"] = data.title
            blog["category"] = data.category
            blog["contents"] = data.contents
    log_event("blog_update", "success", request, blog_id=blog_id, status=200)
    return {"id": blog_id, "title": data.title, "category": data.category, "contents": data.contents}


@app.delete("/blogs/{blog_id}", status_code=204)
async def delete_blog(blog_id: int, request: Request):
    for index, blog in enumerate(blogs):
        if blog["id"] == blog_id:
            blogs.pop(index)
        if blog is None:
            log_event("blog_delete", "failure", request, blog_id=blog_id, status=404)
            raise HTTPException(status_code=404, detail="Blog not found.")
    log_event("blog_delete", "success", request, blog_id=blog_id, status=200)
    return {"message": "Blog deleted."}



