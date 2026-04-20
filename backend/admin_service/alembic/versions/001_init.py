"""Create admin service tables

Revision ID: 001_init
Revises: 
Create Date: 2026-04-20 20:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = '001_init'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create audit_logs table
    op.create_table(
        'audit_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('action', sa.String(length=255), nullable=False),
        sa.Column('resource_type', sa.String(length=100), nullable=False),
        sa.Column('resource_id', sa.String(length=255), nullable=True),
        sa.Column('details', postgresql.JSON(), nullable=True),
        sa.Column('ip_address', sa.String(length=45), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='success'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('idx_audit_logs_user_id', 'user_id'),
        sa.Index('idx_audit_logs_action', 'action'),
        sa.Index('idx_audit_logs_resource_type', 'resource_type'),
        sa.Index('idx_audit_logs_created_at', 'created_at')
    )
    
    # Create gap_analysis table
    op.create_table(
        'gap_analysis',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('category', sa.String(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('severity', sa.String(length=50), nullable=False, server_default='medium'),
        sa.Column('affected_queries', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('suggested_documents', postgresql.JSON(), nullable=True),
        sa.Column('resolution_priority', sa.String(length=50), nullable=False, server_default='medium'),
        sa.Column('detected_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_details', postgresql.JSON(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('idx_gap_analysis_severity', 'severity'),
        sa.Index('idx_gap_analysis_category', 'category'),
        sa.Index('idx_gap_analysis_detected_at', 'detected_at'),
        sa.Index('idx_gap_analysis_resolved_at', 'resolved_at')
    )
    
    # Create analytics_snapshots table
    op.create_table(
        'analytics_snapshots',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('total_queries', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('avg_response_time', sa.Float(), nullable=False, server_default='0'),
        sa.Column('active_users', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_documents', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('system_load', postgresql.JSON(), nullable=True),
        sa.Column('details', postgresql.JSON(), nullable=True),
        sa.Column('captured_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('idx_analytics_snapshots_captured_at', 'captured_at')
    )
    
    # Create system_health table
    op.create_table(
        'system_health',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('cpu_usage', sa.Float(), nullable=False, server_default='0'),
        sa.Column('memory_usage', sa.Float(), nullable=False, server_default='0'),
        sa.Column('disk_usage', sa.Float(), nullable=False, server_default='0'),
        sa.Column('uptime', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('database_status', sa.String(length=50), nullable=False, server_default='unknown'),
        sa.Column('last_check', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('idx_system_health_last_check', 'last_check')
    )


def downgrade() -> None:
    op.drop_table('system_health')
    op.drop_table('analytics_snapshots')
    op.drop_table('gap_analysis')
    op.drop_table('audit_logs')
