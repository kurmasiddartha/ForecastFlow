import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database import mongo_manager, init_database_indexes
from app.routes.api import api_router
from app.routes.health import router as health_router

logging.basicConfig(
    level=logging.INFO if not settings.APP_DEBUG else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("forecastflow.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown lifecycle."""
    logger.info("Starting up %s (v%s)...", settings.APP_NAME, settings.APP_VERSION)
    # Initialize MongoDB Atlas connection
    connected = await mongo_manager.connect()
    if connected and mongo_manager.db is not None:
        await init_database_indexes(mongo_manager.db)
        try:
            cursor = mongo_manager.db.users.find({"full_name": {"$regex": "siddu", "$options": "i"}})
            async for doc in cursor:
                new_name = doc["full_name"].replace("Siddu", "Rahul").replace("siddu", "rahul")
                await mongo_manager.db.users.update_one({"_id": doc["_id"]}, {"$set": {"full_name": new_name}})
        except Exception as e:
            logger.warning("Could not auto-migrate user names: %s", e)

        try:
            from app.services.seed_service import PRODUCT_IMAGE_MAP
            for sku, img_url in PRODUCT_IMAGE_MAP.items():
                await mongo_manager.db.products.update_many(
                    {"sku": sku, "$or": [{"image_url": None}, {"image_url": {"$exists": False}}]},
                    {"$set": {"image_url": img_url}}
                )
        except Exception as e:
            logger.warning("Could not auto-migrate product images: %s", e)
    else:
        logger.warning(
            "MongoDB not currently connected. System started in degraded state. "
            "Please check MONGODB_URL in environment configuration."
        )

    yield

    logger.info("Shutting down %s...", settings.APP_NAME)
    await mongo_manager.disconnect()


def create_application() -> FastAPI:
    """Application factory for ForecastFlow FastAPI backend."""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        debug=settings.APP_DEBUG,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Configure CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_origin_regex=r"^https:\/\/.*\.vercel\.app$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Top-level direct health check route for infrastructure / load balancers
    app.include_router(health_router, prefix="", tags=["System"])

    # Versioned API routes
    app.include_router(api_router, prefix=settings.API_V1_STR)

    @app.exception_handler(Exception)
    async def global_exception_handler(request, exc: Exception):
        logger.exception("Unhandled error processing %s: %s", request.url.path, exc)
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=500,
            content={"detail": f"Internal server error: {str(exc)}"},
        )

    @app.get("/", tags=["System"], summary="API Root")
    async def root():
        return {
            "name": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "docs": "/docs",
            "health": "/health",
            "api_v1": settings.API_V1_STR,
        }

    return app


app = create_application()

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.APP_DEBUG,
    )
