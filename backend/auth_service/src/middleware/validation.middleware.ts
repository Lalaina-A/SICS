import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ApiResponse } from '../types';

export const validate = (schema: Joi.ObjectSchema) => {
  return (
    req: Request,
    res: Response<ApiResponse>,
    next: NextFunction
  ): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((detail) => `${detail.path.join('.')}: ${detail.message}`);
      res.status(400).json({
        success: false,
        message: messages[0] || 'Validation error',
        errors: messages,
      });
      return;
    }

    req.body = value;
    next();
  };
};

export const schemas = {

  // User registration validation

  register: Joi.object({
    username: Joi.string()
      .alphanum()
      .min(3)
      .max(30)
      .required()
      .messages({
        'string.alphanum': 'Username must only contain letters and numbers',
        'string.min': 'Username must be at least 3 characters',
        'string.max': 'Username must not exceed 30 characters',
      }),
    email: Joi.string()
      .email()
      .required()
      .lowercase()
      .messages({
        'string.email': 'Please provide a valid email address',
      }),
    password: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.pattern.base':
          'Password must include uppercase, lowercase, numbers, and special characters',
      }),
  }),

  adminCreateUser: Joi.object({
    username: Joi.string()
      .alphanum()
      .min(3)
      .max(30)
      .required(),
    email: Joi.string()
      .email()
      .required()
      .lowercase(),
    password: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
      .required(),
    role: Joi.string().valid('ADMIN', 'MANAGER', 'USER').optional(),
    clearance_level: Joi.number().integer().min(1).max(4).optional(),
    employee_id: Joi.string()
      .trim()
      .uppercase()
      .min(2)
      .max(40)
      .pattern(/^[A-Z0-9._-]+$/)
      .required()
      .messages({
        'string.pattern.base': 'Employee ID must only contain letters, numbers, dots, underscores, or dashes',
      }),
    first_name: Joi.string().trim().min(1).max(80).required(),
    last_name: Joi.string().trim().min(1).max(80).required(),
    display_name: Joi.string().trim().max(160).allow('', null).optional(),
    job_title: Joi.string().trim().max(120).allow('', null).optional(),
    department: Joi.string().trim().max(120).allow('', null).optional(),
    team: Joi.string().trim().max(120).allow('', null).optional(),
    phone: Joi.string().trim().max(40).allow('', null).optional(),
    office_location: Joi.string().trim().max(120).allow('', null).optional(),
    manager_id: Joi.string().trim().uuid().allow('', null).optional(),
    hired_at: Joi.date().iso().allow(null).optional(),
  }),

  // User login validation (accepts email or username in `email` field)
  login: Joi.object({
    email: Joi.string()
      .required()
      .lowercase()
      .messages({
        'string.empty': 'Email or username is required',
        'any.required': 'Email or username is required',
      }),
    password: Joi.string().required().messages({
      'any.required': 'Password is required',
    }),
  }),

  // Email verification validation

  verifyEmail: Joi.object({
    token: Joi.string().required().messages({
      'any.required': 'Verification token is required',
    }),
  }),

  // 2FA verification validation (TOTP code)

  verify2FA: Joi.object({
    code: Joi.string()
      .length(6)
      .pattern(/^\d{6}$/)
      .required()
      .messages({
        'string.length': '2FA code must be 6 digits',
        'string.pattern.base': '2FA code must contain only digits',
        'any.required': '2FA code is required',
      }),
  }),

  // 2FA setup confirmation validation

  confirm2FA: Joi.object({
    secret: Joi.string()
      .required()
      .messages({
        'any.required': 'TOTP secret is required',
      }),
    code: Joi.string()
      .length(6)
      .pattern(/^\d{6}$/)
      .required()
      .messages({
        'string.length': '2FA code must be 6 digits',
        'string.pattern.base': '2FA code must contain only digits',
        'any.required': '2FA code is required',
      }),
  }),

  // 2FA disable validation

  updateProfile: Joi.object({
    username: Joi.string().alphanum().min(3).max(30).messages({
      "string.alphanum": "Username must only contain letters and numbers without space",
      "string.min": "Username must be at least 3 characters",
      "string.max": "Username must not exceed 30 characters",
    }),
    email: Joi.string().email().lowercase().messages({
      "string.email": "Please provide a valid email address",
    }),
    phone: Joi.string().trim().max(40).allow("", null).optional().messages({
      "string.max": "Phone number must not exceed 40 characters",
    }),
    avatar_url: Joi.alternatives()
      .try(
        Joi.string().uri({ scheme: ["http", "https"] }),
        Joi.string().pattern(/^\/avatars\/[a-zA-Z0-9._-]+$/),
      )
      .optional()
      .messages({
        "alternatives.match": "Avatar must be a valid URL",
        "string.uri": "Avatar must be a valid URL",
        "string.pattern.base": "Avatar must be a valid URL",
      }),
  }),

  searchUsers: Joi.object({
    query: Joi.string().min(2).max(50).required().messages({
      "string.min": "Search query must be at least 2 characters",
      "string.max": "Search query must not exceed 50 characters",
      "any.required": "Search query is required",
    }),
  }),

  // Request password reset validation

  requestPasswordReset: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .lowercase()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required',
      }),
  }),

  resetPassword: Joi.object({
    token: Joi.string()
      .required()
      .messages({
        'any.required': 'Reset token is required',
      }),
    newPassword: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.pattern.base':
          'Password must include uppercase, lowercase, numbers, and special characters',
        'any.required': 'New password is required',
      }),
  }),

  disable2FA: Joi.object({
    password: Joi.string()
      .allow('')
      .optional()
      .messages({
        'string.base': 'Password must be a string',
      }),
  }),
};
