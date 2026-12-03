"""
Project business logic service.

All project operations enforce ownership — users can only access their own projects.
Conforms strictly to Phase 2 specifications.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.source_file import SourceFile
from app.models.test_generation import TestGeneration
from app.models.test_result import TestResult
from app.schemas.project import ProjectCreate, ProjectOut, ProjectUpdate


class ProjectService:
    """Stateless project service."""

    @staticmethod
    def create_project(db: Session, user_id: str, payload: ProjectCreate) -> Project:
        project = Project(
            id=str(uuid.uuid4()),
            user_id=user_id,
            name=payload.name.strip(),
            description=payload.description.strip() if payload.description else None,
            language=payload.language or "Java",
            java_version=payload.java_version or "17",
            build_tool=payload.build_tool or "Maven",
            status="Draft",
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        return project

    @staticmethod
    def list_projects(db: Session, user_id: str) -> list[Project]:
        return (
            db.query(Project)
            .filter(Project.user_id == user_id)
            .order_by(Project.created_at.desc())
            .all()
        )

    @staticmethod
    def get_project(db: Session, project_id: str, user_id: str) -> Project | None:
        return (
            db.query(Project)
            .filter(Project.id == project_id, Project.user_id == user_id)
            .first()
        )

    @staticmethod
    def get_project_or_raise(db: Session, project_id: str, user_id: str) -> Project:
        project = ProjectService.get_project(db, project_id, user_id)
        if project is None:
            raise ValueError("Project not found")
        return project

    @staticmethod
    def build_project_out(db: Session, project: Project) -> ProjectOut:
        source_count = (
            db.query(SourceFile).filter(SourceFile.project_id == project.id).count()
        )
        latest_res = (
            db.query(TestResult)
            .filter(TestResult.project_id == project.id)
            .order_by(TestResult.created_at.desc())
            .first()
        )
        latest_cov = latest_res.line_coverage if latest_res and latest_res.line_coverage is not None else None

        effective_status = project.status
        if (effective_status or "Draft").lower() == "draft":
            if latest_res is not None:
                if latest_res.execution_success or latest_res.status == "completed":
                    effective_status = "Completed"
                elif latest_res.status in ("compilation_failed", "failed", "timeout"):
                    effective_status = "Failed"
            else:
                has_gen = (
                    db.query(TestGeneration.id)
                    .filter(
                        TestGeneration.project_id == project.id,
                        TestGeneration.status == "generated",
                    )
                    .first()
                )
                if has_gen is not None:
                    effective_status = "Ready"

        return ProjectOut(
            id=project.id,
            name=project.name,
            description=project.description,
            language=project.language,
            java_version=project.java_version or "17",
            build_tool=project.build_tool,
            status=effective_status,
            user_id=project.user_id,
            owner_id=project.user_id,
            source_file_count=source_count,
            latest_coverage=latest_cov,
            created_at=project.created_at,
            updated_at=project.updated_at,
        )

    @staticmethod
    def update_project(
        db: Session, project_id: str, user_id: str, payload: ProjectUpdate
    ) -> Project:
        project = ProjectService.get_project_or_raise(db, project_id, user_id)
        update_data = payload.model_dump(exclude_none=True)
        for key, value in update_data.items():
            if hasattr(project, key):
                setattr(project, key, value)
        project.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(project)
        return project

    @staticmethod
    def delete_project(db: Session, project_id: str, user_id: str) -> None:
        from app.models.ai_usage import AIUsage
        from app.models.coverage_result import CoverageResult
        from app.models.experiment import Experiment
        from app.models.experiment_metric import ExperimentMetric
        from app.models.experiment_run import ExperimentRun
        from app.models.source_analysis import SourceAnalysis
        from app.models.source_file import SourceFile
        from app.models.test_generation import TestGeneration
        from app.models.test_refinement import TestRefinement
        from app.models.test_result import TestResult

        project = ProjectService.get_project_or_raise(db, project_id, user_id)

        exp_ids = [
            row[0]
            for row in db.query(Experiment.id)
            .filter(Experiment.project_id == project.id)
            .all()
        ]
        if exp_ids:
            db.query(ExperimentMetric).filter(
                ExperimentMetric.experiment_id.in_(exp_ids)
            ).delete(synchronize_session=False)
            db.query(ExperimentRun).filter(
                ExperimentRun.experiment_id.in_(exp_ids)
            ).delete(synchronize_session=False)
            db.query(Experiment).filter(
                Experiment.id.in_(exp_ids)
            ).delete(synchronize_session=False)

        db.query(AIUsage).filter(AIUsage.project_id == project.id).update(
            {AIUsage.project_id: None}, synchronize_session=False
        )
        db.query(CoverageResult).filter(CoverageResult.project_id == project.id).delete(
            synchronize_session=False
        )
        db.query(TestRefinement).filter(TestRefinement.project_id == project.id).delete(
            synchronize_session=False
        )
        db.query(TestResult).filter(TestResult.project_id == project.id).delete(
            synchronize_session=False
        )
        db.query(TestGeneration).filter(TestGeneration.project_id == project.id).delete(
            synchronize_session=False
        )
        db.query(SourceAnalysis).filter(SourceAnalysis.project_id == project.id).delete(
            synchronize_session=False
        )
        db.query(SourceFile).filter(SourceFile.project_id == project.id).delete(
            synchronize_session=False
        )
        db.query(Project).filter(Project.id == project.id).delete(
            synchronize_session=False
        )
        db.commit()
