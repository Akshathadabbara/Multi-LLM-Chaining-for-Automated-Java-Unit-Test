"""
Dashboard API router — live PostgreSQL workspace metrics and DB health status.
"""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import distinct, func, text
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth_middleware import get_current_user
from app.models.experiment import Experiment
from app.models.project import Project
from app.models.test_result import TestResult
from app.models.user import User

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/metrics", summary="Get live workspace metrics from PostgreSQL")
def get_dashboard_metrics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, Any]:
    """
    Query PostgreSQL for live counts of projects, test runs, experiments,
    and available evaluation reports for the authenticated user.
    """
    db.execute(text("SELECT 1"))

    projects_count = (
        db.query(func.count(Project.id))
        .filter(Project.user_id == current_user.id)
        .scalar()
        or 0
    )

    test_runs_count = (
        db.query(func.count(TestResult.id))
        .join(Project, TestResult.project_id == Project.id)
        .filter(Project.user_id == current_user.id)
        .scalar()
        or 0
    )

    experiments_count = (
        db.query(func.count(Experiment.id))
        .filter(Experiment.user_id == current_user.id)
        .scalar()
        or 0
    )

    projects_with_results = (
        db.query(func.count(distinct(TestResult.project_id)))
        .join(Project, TestResult.project_id == Project.id)
        .filter(Project.user_id == current_user.id)
        .scalar()
        or 0
    )

    completed_experiments = (
        db.query(func.count(Experiment.id))
        .filter(
            Experiment.user_id == current_user.id,
            Experiment.status == "completed",
        )
        .scalar()
        or 0
    )

    reports_count = int(projects_with_results) + int(completed_experiments)

    return {
        "database_connected": True,
        "projects_count": int(projects_count),
        "test_runs_count": int(test_runs_count),
        "experiments_count": int(experiments_count),
        "reports_count": reports_count,
    }
