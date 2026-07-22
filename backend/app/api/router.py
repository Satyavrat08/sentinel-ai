from fastapi import APIRouter

from app.api import (
    alerts,
    audit,
    auth,
    chat,
    dashboard,
    incidents,
    logs,
    reports,
    response,
    search,
    system,
    threat_intel,
    users,
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["User Management"])
api_router.include_router(audit.router, prefix="/audit", tags=["Audit Logs"])
api_router.include_router(logs.router, prefix="/logs", tags=["Logs"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
api_router.include_router(incidents.router, prefix="/incidents", tags=["Incidents"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(response.router, prefix="/response", tags=["Response"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
api_router.include_router(threat_intel.router, prefix="/threat-intel", tags=["Threat Intelligence"])
api_router.include_router(chat.router, prefix="/chat", tags=["Chatbot"])
api_router.include_router(search.router, prefix="/search", tags=["Search"])
api_router.include_router(system.router, prefix="/system", tags=["System"])
