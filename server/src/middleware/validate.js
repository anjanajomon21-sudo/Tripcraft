import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} identifier.`, 400));
    }
    return next();
  };
}

export function validateRegister(req, _res, next) {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return next(new AppError('Name must be between 2 and 80 characters.', 400));
  }
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return next(new AppError('Please provide a valid email address.', 400));
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return next(new AppError('Password must be between 6 and 128 characters.', 400));
  }

  return next();
}

export function validateLogin(req, _res, next) {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return next(new AppError('Please provide a valid email address.', 400));
  }
  if (typeof password !== 'string' || password.length === 0) {
    return next(new AppError('Password is required.', 400));
  }

  return next();
}

const VALID_TRAVEL_STYLES = ['Budget', 'Balanced', 'Luxury'];

export function validateTripCreate(req, _res, next) {
  const { destination, budget, travellers, daysCount, startDate, endDate, travelStyle } =
    req.body || {};

  if (typeof destination !== 'string' || destination.trim().length < 2) {
    return next(new AppError('Destination must be at least 2 characters.', 400));
  }

  if (travelStyle !== undefined && !VALID_TRAVEL_STYLES.includes(travelStyle)) {
    return next(new AppError('travelStyle must be Budget, Balanced, or Luxury.', 400));
  }

  if (budget !== undefined) {
    const numBudget = Number(budget);
    if (!Number.isFinite(numBudget) || numBudget < 500) {
      return next(new AppError('Budget must be at least 500.', 400));
    }
  }

  if (travellers !== undefined) {
    const numTravellers = Number(travellers);
    if (!Number.isInteger(numTravellers) || numTravellers < 1 || numTravellers > 20) {
      return next(new AppError('Travellers must be an integer between 1 and 20.', 400));
    }
  }

  if (daysCount !== undefined) {
    const numDays = Number(daysCount);
    if (!Number.isInteger(numDays) || numDays < 1 || numDays > 14) {
      return next(new AppError('Days count must be an integer between 1 and 14.', 400));
    }
  }

  if (startDate && Number.isNaN(new Date(startDate).getTime())) {
    return next(new AppError('Invalid startDate format.', 400));
  }
  if (endDate && Number.isNaN(new Date(endDate).getTime())) {
    return next(new AppError('Invalid endDate format.', 400));
  }
  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
    return next(new AppError('endDate cannot be earlier than startDate.', 400));
  }

  return next();
}

export function validateTripUpdate(req, _res, next) {
  const { title, budget, travellers, isPublic, packingChecklist, travelStyle } = req.body || {};

  if (travelStyle !== undefined && !VALID_TRAVEL_STYLES.includes(travelStyle)) {
    return next(new AppError('travelStyle must be Budget, Balanced, or Luxury.', 400));
  }

  if (title !== undefined && (typeof title !== 'string' || title.trim().length < 2)) {
    return next(new AppError('Trip title must be at least 2 characters.', 400));
  }
  if (budget !== undefined) {
    const numBudget = Number(budget);
    if (!Number.isFinite(numBudget) || numBudget < 500) {
      return next(new AppError('Budget must be at least 500.', 400));
    }
  }
  if (travellers !== undefined) {
    const numTravellers = Number(travellers);
    if (!Number.isInteger(numTravellers) || numTravellers < 1 || numTravellers > 20) {
      return next(new AppError('Travellers must be an integer between 1 and 20.', 400));
    }
  }
  if (isPublic !== undefined && typeof isPublic !== 'boolean') {
    return next(new AppError('isPublic must be a boolean.', 400));
  }
  if (packingChecklist !== undefined && !Array.isArray(packingChecklist)) {
    return next(new AppError('packingChecklist must be an array.', 400));
  }

  return next();
}
