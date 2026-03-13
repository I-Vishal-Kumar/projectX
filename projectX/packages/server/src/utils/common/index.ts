/**
 * Common utilities index
 * Export all reusable utilities from a single entry point
 */

// Error handling
export * from './errors.js'

// Validation (primary source for isValidEmail)
export * from './validation.js'

// IDs
export * from './ids.js'

// Pagination
export * from './pagination.js'

// Constants
export * from './constants.js'

// Database (primary source for some utilities, excludes duplicates)
export {
  checkOwnership as checkResourceOwnership,
  getResourceOwnerId,
  paginatedQuery,
  findOrThrowNotFound,
  exists,
  softDelete,
  restore,
} from './database.js'

// Authorization (excludes getResourceOwnerId - use from database.js)
export {
  checkRole,
  requireRole,
  isOwner,
  requireOwnership,
  canModify,
  requireModifyPermission,
  isAdmin,
  isModeratorOrAdmin,
  isEmployer,
  requireAdmin,
  requireModeratorOrAdmin,
} from './authorization.js'

// Authentication
export * from './auth.js'

// Date/Time
export * from './datetime.js'

// Responses (excludes ErrorResponse - use from errors.js)
export {
  type SuccessResponse,
  createSuccessResponse,
  createPaginatedResponse,
  createErrorResponse,
} from './responses.js'

// Queries (primary source for buildTextSearchQuery, buildDateRangeQuery)
export * from './queries.js'

// Transactions
export * from './transactions.js'

// Rate limiting
export * from './rateLimit.js'

// Email (excludes isValidEmail - use from validation.js)
export {
  sanitizeEmail,
  formatEmailSubject,
  formatEmailTemplate,
  getEmailDomain,
  isEmailFromDomain,
} from './email.js'

// Files
export * from './files.js'

// Type guards (excludes isValidEmail - use from validation.js)
export {
  isObjectId,
  isString,
  isNumber,
  isDate,
  isArray,
  isObject,
  isDefined,
  isEmpty,
} from './typeGuards.js'
