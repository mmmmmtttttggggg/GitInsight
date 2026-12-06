from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import users, github, scans, rubrics
from config import settings

app = FastAPI(title="GitAnalyzer API", version="1.0.0")

# CORS — allows your React frontend (port 3000) to call this backend
# Without this the browser blocks every request
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        settings.FRONTEND_URL,   # production URL when deployed
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all route groups
app.include_router(users.router,   prefix="/api/users",   tags=["users"])
app.include_router(github.router,  prefix="/api/github",  tags=["github"])
app.include_router(scans.router,   prefix="/api/scans",   tags=["scans"])
app.include_router(rubrics.router, prefix="/api/rubrics", tags=["rubrics"])

@app.get("/health")
async def health():
    return {"status": "ok"}