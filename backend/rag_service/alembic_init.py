"""SQLAlchemy-utils for database initialization"""

from app.database import engine, Base
from app.models import Document, DocumentChunk, UserQuery, RAGSession


def init_db():
    """Initialize database - create all tables"""
    Base.metadata.create_all(bind=engine)
    print("✅ Database initialized")


if __name__ == "__main__":
    init_db()
