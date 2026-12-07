from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from matchscore_algorithm import batch_matchscore, examples


app = FastAPI(title="ScaleVestX Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"ok": True}

@app.get("/api/examples")
def get_examples():
    return {"examples": examples()}

@app.post("/api/matchscore/batch")
def post_matchscore(payload: dict):
    return batch_matchscore(payload)
