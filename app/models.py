from sqlalchemy import JSON, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

from .config import settings

engine = create_engine(settings.database)


class Base(DeclarativeBase):
    pass


class Student(Base):
    __tablename__ = "students"
    id: Mapped[str] = mapped_column(primary_key=True)
    profile: Mapped[dict] = mapped_column(JSON, default=dict)
    cards: Mapped[dict] = mapped_column(JSON, default=dict)


class Lesson(Base):
    __tablename__ = "lessons"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner: Mapped[str] = mapped_column(index=True)
    data: Mapped[dict] = mapped_column(JSON)


def migrate() -> None:
    with engine.begin() as c:
        version = c.exec_driver_sql("PRAGMA user_version").scalar()
        if version == 0:
            Base.metadata.create_all(c)
            c.exec_driver_sql("PRAGMA user_version=1")
        elif version != 1:
            raise RuntimeError("Unsupported schema")


def database():
    with Session(engine, expire_on_commit=False) as db:
        yield db
