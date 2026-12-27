import asyncio
import json
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.config import settings
from app.gemini import ProviderError
from app.models import migrate
from app.routes import router
from app.sessions import expire_idle, identify


@asynccontextmanager
async def lifespan(app: FastAPI):
    migrate()
    cleanup = asyncio.create_task(expire_idle())
    try:
        yield
    finally:
        cleanup.cancel()
        await asyncio.gather(cleanup, return_exceptions=True)


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(router)
app.mount("/static", StaticFiles(directory="static"))
templates = Jinja2Templates(directory="templates")


@app.exception_handler(RequestValidationError)
async def invalid(request: Request, exc: Exception):
    return JSONResponse({"detail": "Dados inválidos."}, 422)


@app.exception_handler(ProviderError)
async def provider(request: Request, exc: Exception):
    return JSONResponse({"detail": str(exc)}, 502)


@app.middleware("http")
async def secure(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/"):
        if request.headers.get("host") != settings.origin.split("//")[-1] or (
            request.method != "GET" and request.headers.get("origin") != settings.origin
        ):
            return JSONResponse({}, 403)
        if request.method == "POST":
            limit = {"/api/import": 6000000, "/api/finish": 500000}.get(path, 64000)
            size = request.headers.get("content-length", "")
            if not size.isdecimal() or len(size) > 9 or int(size) > limit:
                return JSONResponse({"detail": "Tamanho inválido."}, 413)
        token, v = identify(request)
        request.state.visitor = v
        if v.lock.locked():
            return JSONResponse({"detail": "Operação em andamento."}, 409)
        if request.method == "POST" and not v.allow(path):
            return JSONResponse(
                {"detail": "Muitas solicitações. Aguarde um minuto."},
                429,
                headers={"Retry-After": "60"},
            )
        async with v.lock:
            response = await call_next(request)
        if path == "/api/data" and request.method == "DELETE":
            response.delete_cookie("folonia")
        else:
            response.set_cookie(
                "folonia",
                token,
                max_age=31536000,
                httponly=True,
                secure=settings.origin.startswith("https"),
                samesite="strict",
            )
        response.headers["Cache-Control"] = "no-store"
        logging.getLogger("uvicorn.error").info(
            json.dumps(
                {
                    "event": "api",
                    "status": response.status_code,
                    "method": request.method,
                }
            )
        )
    else:
        response = await call_next(request)
    response.headers["Content-Security-Policy"] = (
        f"default-src 'self'; connect-src 'self' wss://generativelanguage.googleapis.com {settings.supabase_url}; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'"
    )
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = (
        "camera=(), geolocation=(), microphone=(self)"
    )
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.get("/")
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "cloud_url": settings.supabase_url
            if settings.supabase_publishable_key
            else "",
            "public_key": settings.supabase_publishable_key,
            "deployment": "local",
        },
    )


@app.get("/sw.js")
async def worker():
    return FileResponse("static/sw.js")
