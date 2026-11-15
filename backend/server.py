from fastapi import FastAPI, APIRouter

# SKYVERSE v1 runs fully offline in the browser/app; the backend only exposes a health check.
app = FastAPI()
api = APIRouter(prefix="/api")


@api.get("/")
async def root():
    return {"message": "SKYVERSE offline game - no server features in v1"}


app.include_router(api)
