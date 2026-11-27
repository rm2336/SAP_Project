#https://fastapi.tiangolo.com/tutorial/first-steps/
#https://sqlmodel.tiangolo.com/tutorial/create-db-and-table/
#https://sqlmodel.tiangolo.com/tutorial/connect/create-connected-tables/#create-the-team-table
#https://sqlmodel.tiangolo.com/advanced/datetime/
from fastapi import FastAPI
from sqlmodel import Field, SQLModel, create_engine
from datetime import datetime, UTC

class Account(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str
    password: str
    email: str
    role: str

class Post(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    title: str
    contents: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(UTC))
    blog_id: int | None = Field(default=None, foreign_key="blog.id")

class Blog(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    account_id: int | None = Field(default=None, foreign_key="account.id")
    title: str
    category: str

sqlite_file_name = "database.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"

engine = create_engine(sqlite_url, echo=True)

SQLModel.metadata.create_all(engine)

app = FastAPI()

@app.get("/")
async def root():
    return {"message": "This is a minimal example."}

