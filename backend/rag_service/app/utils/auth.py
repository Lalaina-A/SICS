"""Authentication and JWT utilities"""

import logging
from typing import Optional, Dict
from datetime import datetime, timedelta
from jose import JWTError, jwt
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()
security = HTTPBearer()


async def verify_jwt_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict:
    """Verify JWT token and extract claims"""
    try:
        token = credentials.credentials
        payload = jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM]
        )
        
        user_id: str = payload.get("userId")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing userId"
            )
        
        return {
            "user_id": user_id,
            "username": payload.get("username", ""),
            "email": payload.get("email"),
            "role": payload.get("role"),
            "clearance_level": payload.get("clearance_level", 1),
        }
    
    except JWTError as e:
        logger.error(f"JWT verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    except Exception as e:
        logger.error(f"Authentication error: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed"
        )


async def verify_internal_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    """Verify internal service token"""
    try:
        token = credentials.credentials
        if token != settings.INTERNAL_SERVICE_TOKEN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid internal token"
            )
        return "internal-service"
    except Exception as e:
        logger.error(f"Internal token verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid internal token"
        )


def create_jwt_token(
    user_id: str,
    email: str,
    role: str,
    clearance_level: int,
    expires_delta: Optional[timedelta] = None
) -> str:
    """Create JWT token"""
    try:
        if expires_delta is None:
            expires_delta = timedelta(hours=settings.JWT_EXPIRATION_HOURS)
        
        expire = datetime.utcnow() + expires_delta
        
        payload = {
            "userId": user_id,
            "email": email,
            "role": role,
            "clearance_level": clearance_level,
            "exp": expire,
        }
        
        token = jwt.encode(
            payload,
            settings.JWT_SECRET,
            algorithm=settings.JWT_ALGORITHM
        )
        
        return token
    except Exception as e:
        logger.error(f"Failed to create JWT token: {e}")
        raise
